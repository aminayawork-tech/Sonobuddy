export const runtime = 'nodejs';
export const maxDuration = 60;

import { createHash } from 'crypto';
import { PUSH_TOPICS, locKey, topicKey } from '@/lib/pushTopics';
import { NextRequest, NextResponse } from 'next/server';
import http2 from 'http2';
import crypto from 'crypto';
import { Redis } from '@upstash/redis';
import { webpush, stripHtml, type PushSubscriptionData } from '@/lib/webpush';
import { getDailyHook, isJobDay } from '@/lib/tips';
import { getJobs, withFeaturedFirst } from '@/lib/jobs';
import { analyticsDayKey } from '@/lib/date';
import { fcmServiceAccount, fcmAccessToken, sendOneFcm } from '@/lib/fcm';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

async function buildApnsJwt(keyPem: string, keyId: string, teamId: string): Promise<string> {
  const pemStripped = keyPem
    .replace(/-----BEGIN.*?-----/g, '')
    .replace(/-----END.*?-----/g, '')
    .replace(/\s/g, '');
  const keyDer = Buffer.from(pemStripped, 'base64');

  const key = await crypto.subtle.importKey(
    'pkcs8',
    keyDer,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );

  const header = Buffer.from(JSON.stringify({ alg: 'ES256', kid: keyId })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ iss: teamId, iat: Math.floor(Date.now() / 1000) })).toString('base64url');
  const signingInput = `${header}.${payload}`;

  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: { name: 'SHA-256' } },
    key,
    new TextEncoder().encode(signingInput)
  );

  return `${signingInput}.${Buffer.from(sig).toString('base64url')}`;
}

function sendOneApns(
  deviceToken: string,
  body: string,
  jwt: string,
  bundleId: string,
  production: boolean
): Promise<{ status: number; reason: string | null }> {
  const host = production ? 'api.push.apple.com' : 'api.sandbox.push.apple.com';

  return new Promise((resolve) => {
    const client = http2.connect(`https://${host}`);
    client.on('error', (err) => resolve({ status: 0, reason: `connect:${err.message}` }));

    const req = client.request({
      ':method': 'POST',
      ':path': `/3/device/${deviceToken}`,
      'authorization': `bearer ${jwt}`,
      'apns-push-type': 'alert',
      'apns-topic': bundleId,
      'apns-priority': '10',
      'content-type': 'application/json',
      'content-length': Buffer.byteLength(body).toString(),
    });

    req.write(body);
    req.end();

    let status = 0;
    req.on('response', (headers) => { status = Number(headers[':status']); });

    let data = '';
    req.on('data', (chunk: Buffer) => { data += chunk; });
    req.on('end', () => {
      try { client.close(); } catch { /* ignore */ }
      if (status === 200) {
        resolve({ status: 200, reason: null });
      } else {
        try {
          resolve({ status, reason: JSON.parse(data).reason ?? `HTTP_${status}` });
        } catch {
          resolve({ status, reason: `HTTP_${status}` });
        }
      }
    });

    req.on('error', (err) => {
      try { client.close(); } catch { /* ignore */ }
      resolve({ status: 0, reason: `req:${err.message}` });
    });
  });
}

// Called by Vercel Cron (see vercel.json). Protected by CRON_SECRET.
export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const customTitle = searchParams.get('title');
    const customBody  = searchParams.get('body');
    const customUrl   = searchParams.get('url');
    // Optional: send to one platform only (e.g. a test to Android phones
    // without notifying every iPhone). Omitted = all platforms.
    const only = searchParams.get('only'); // 'web' | 'ios' | 'android' | null
    const wants = (p: 'web' | 'ios' | 'android') => !only || only === p;

    // Alternates with a job posting on "job days" (see isJobDay()). This
    // previously ate this function's 30s send budget whenever Adzuna was
    // slow or hanging, since it ran ahead of the actual web push / APNs
    // loops below — on a job day, that could mean some or all devices never
    // got reached before the timeout. getJobs() is race'd against a hard
    // 5s timeout here so a slow Adzuna call can never block the sends;
    // it just falls back to the article hook instead.
    // One daily tip per day: a manual test send and the (often late) GitHub
    // schedule must not both reach people. Custom sends are never skipped.
    // Not under push:*, which is the web-subscription keyspace scanned below.
    const isDaily = !customTitle && !customBody && !only;
    const sentKey = `pushlog:daily-sent:${analyticsDayKey(Date.now())}`;
    if (isDaily && searchParams.get('force') !== '1' && await redis.get(sentKey)) {
      return NextResponse.json({ skipped: true, reason: 'daily tip already delivered today' });
    }

    const hook = getDailyHook();
    let notifTitle = customTitle ?? hook.title;
    let notifBody  = customBody  ?? hook.preview;
    let notifUrl   = customUrl || (hook.articleSlug ? `/articles/${hook.articleSlug}` : '/home');

    if (!customTitle && !customBody && isJobDay()) {
      try {
        const [job] = await Promise.race([
          getJobs().then(withFeaturedFirst),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error('jobs timeout')), 5000)),
        ]);
        if (job) {
          notifTitle = '📋 New Sonography Job Posted';
          // Company name is intentionally left out — it's gated behind
          // premium on the Jobs page itself, so the push shouldn't leak it.
          notifBody = `${job.title} — ${job.location || 'multiple locations'}. Tap to view and apply.`;
          notifUrl = '/jobs';
        }
      } catch {
        // Adzuna/Redis hiccup or the 5s timeout — fall through to the article hook already set above.
      }
    }

    // ── Topics ──────────────────────────────────────────────────────────────
    // Devices that chose notification topics (onboarding or the menu) only
    // get sends for those topics. Devices that never chose keep getting
    // everything. The daily send is 'jobs' on job days and 'tips' otherwise;
    // a custom send can name its topic with ?topic=.
    const topicParam = searchParams.get('topic');
    const topic: string | null = topicParam && (PUSH_TOPICS as readonly string[]).includes(topicParam)
      ? topicParam
      : (customTitle || customBody) ? null : notifUrl === '/jobs' ? 'jobs' : 'tips';
    const topicMap = new Map<string, string[]>();
    let tCursor = 0;
    do {
      const [next, keys] = await redis.scan(tCursor, { match: 'ptopics:*', count: 200 });
      tCursor = Number(next);
      if (keys.length) {
        const vals = await redis.mget<(string | string[] | null)[]>(...keys);
        keys.forEach((k, i) => {
          const v = vals[i];
          try { const arr = typeof v === 'string' ? JSON.parse(v) : v; if (Array.isArray(arr)) topicMap.set(k, arr); } catch { /* skip */ }
        });
      }
    } while (tCursor !== 0);
    // Devices that gave a city/ZIP for job alerts. Every daily send checks
    // for openings near them that are new since the last check: if there
    // are, that device's notification today is the job alert (still one
    // notification a day). On job days everyone else with a place gets an
    // opening near them, as before.
    const isJobSend = !customTitle && !customBody && notifUrl === '/jobs';
    const hashOf = (token: string) => createHash('sha256').update(token).digest('hex').slice(0, 32);
    const locMap = new Map<string, string>();
    const jobByLoc = new Map<string, { title: string; body: string; url: string } | null>();
    const newByLoc = new Map<string, { title: string; body: string; url: string }>();
    const seenToAdd = new Map<string, string[]>();
    const seenKey = (place: string) => `jobseen:${createHash('sha256').update(place).digest('hex').slice(0, 24)}`;
    if (isDaily || isJobSend) {
      let lCursor = 0;
      do {
        const [next, keys] = await redis.scan(lCursor, { match: 'ploc:*', count: 200 });
        lCursor = Number(next);
        if (keys.length) {
          const vals = await redis.mget<(string | null)[]>(...keys);
          keys.forEach((k, i) => { const v = vals[i]; if (typeof v === 'string' && v.trim()) locMap.set(k, v.trim()); });
        }
      } while (lCursor !== 0);
      const places = Array.from(new Set(Array.from(locMap.values(), (v) => v.toLowerCase()))).slice(0, 40);
      await Promise.all(places.map(async (place) => {
        const label = Array.from(locMap.values()).find((v) => v.toLowerCase() === place) ?? place;
        try {
          const jobs = await Promise.race([
            getJobs(place),
            new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 6000)),
          ]);
          const job = jobs[0];
          jobByLoc.set(place, job ? {
            title: `📍 New sonography job near ${label}`,
            body: `${job.title} — ${job.location || place}. Tap to view and apply.`,
            url: `/jobs?q=${encodeURIComponent(place)}`,
          } : null);
          // Openings not seen at this place before. The first check only
          // records what's there, so nobody gets an alert for old listings.
          const seen = new Set(((await redis.smembers(seenKey(place))) ?? []).map(String));
          const fresh = jobs.filter((j) => !seen.has(j.id));
          if (seen.size && fresh.length) {
            const n = fresh.length;
            newByLoc.set(place, {
              title: `📍 ${n === 1 ? 'New sonography job' : `${n} new sonography jobs`} near ${label}`,
              body: `${fresh[0].title} — ${fresh[0].location || label}${n > 1 ? `, and ${n - 1} more` : ''}. Tap to view and apply.`,
              url: `/jobs?q=${encodeURIComponent(place)}`,
            });
          }
          if (jobs.length) seenToAdd.set(place, jobs.map((j) => j.id));
        } catch { jobByLoc.set(place, null); }
      }));
    }
    type Msg = { title: string; body: string; url: string; topic: string | null };
    /** The message for one device: new jobs near it, else (job days) a job near it, else the shared one. */
    const msgFor = (platform: 'web' | 'ios' | 'android', token: string): Msg => {
      const chosenTopics = topicMap.get(topicKey(platform, hashOf(token)));
      const wantsJobs = !chosenTopics || chosenTopics.includes('jobs');
      const place = wantsJobs ? locMap.get(locKey(platform, hashOf(token)))?.toLowerCase() : undefined;
      if (place && isDaily) {
        const fresh = newByLoc.get(place);
        if (fresh) return { ...fresh, topic: 'jobs' };
      }
      if (place && isJobSend) {
        const near = jobByLoc.get(place);
        if (near) return { ...near, topic: 'jobs' };
      }
      return { title: notifTitle, body: notifBody, url: notifUrl, topic };
    };
    let skippedByTopic = 0;
    /** Whether this device gets its message, by the topics it chose. */
    const allowed = (platform: 'web' | 'ios' | 'android', token: string) => {
      const chosen = topicMap.get(topicKey(platform, hashOf(token)));
      // Turned every topic off: nothing at all, not even "everyone" sends.
      if (chosen && chosen.length === 0) { skippedByTopic++; return false; }
      const t = msgFor(platform, token).topic;
      if (!t || !chosen || chosen.includes(t)) return true;
      // This device didn't choose today's topic.
      skippedByTopic++;
      return false;
    };

    // ── 1. Web Push (browser subscribers) ───────────────────────────────────
    let webSent = 0;
    let webFailed = 0;

    let cursor = 0;
    if (wants('web')) do {
      const [nextCursor, keys] = await redis.scan(cursor, { match: 'push:*', count: 100 });
      cursor = Number(nextCursor);

      for (const key of keys) {
        const raw = await redis.get<string>(key);
        if (!raw) continue;
        let subscription: PushSubscriptionData;
        try {
          subscription = typeof raw === 'string' ? JSON.parse(raw) : raw;
        } catch { continue; }
        if (!allowed('web', subscription.endpoint)) continue;

        try {
          await webpush.sendNotification(
            subscription as unknown as Parameters<typeof webpush.sendNotification>[0],
            JSON.stringify(msgFor('web', subscription.endpoint))
          );
          webSent++;
        } catch (err: unknown) {
          if (err && typeof err === 'object' && 'statusCode' in err && (err as { statusCode: number }).statusCode === 410) {
            await redis.del(key);
          }
          webFailed++;
        }
      }
    } while (cursor !== 0);

    // ── 2. APNs (iOS native app) ─────────────────────────────────────────────
    let apnsSent = 0;
    let apnsFailed = 0;
    // Apple's rejection reasons, counted, so the daily run's log says *why*
    // sends failed (e.g. InvalidProviderToken = wrong key/team ID) instead
    // of only how many.
    const apnsReasons: Record<string, number> = {};
    const apnsConfigured = !!(process.env.APNS_KEY && process.env.APNS_KEY_ID && process.env.APNS_TEAM_ID);

    const apnsKey = process.env.APNS_KEY;
    const apnsKeyId = process.env.APNS_KEY_ID;
    const apnsTeamId = process.env.APNS_TEAM_ID;

    if (wants('ios') && apnsKey && apnsKeyId && apnsTeamId) {
      // Restore real newlines if Vercel stored them escaped
      let apnsKeyPem = apnsKey.replace(/\\n/g, '\n');
      if (!apnsKeyPem.includes('-----BEGIN')) {
        apnsKeyPem = `-----BEGIN PRIVATE KEY-----\n${apnsKeyPem.trim()}\n-----END PRIVATE KEY-----`;
      }

      const jwt = await buildApnsJwt(apnsKeyPem, apnsKeyId, apnsTeamId);
      const apnsPayload = JSON.stringify({
        aps: {
          alert: { title: notifTitle, body: notifBody },
          sound: 'default',
        },
        url: notifUrl,
      });

      let apnsCursor = 0;
      do {
        const [nextCursor, keys] = await redis.scan(apnsCursor, { match: 'apns:*', count: 100 });
        apnsCursor = Number(nextCursor);

        for (const key of keys) {
          const token = await redis.get<string>(key);
          if (!token) continue;
          if (!allowed('ios', token)) continue;

          const m = msgFor('ios', token);
          const payload = m.title === notifTitle && m.body === notifBody ? apnsPayload
            : JSON.stringify({ aps: { alert: { title: m.title, body: m.body }, sound: 'default' }, url: m.url });
          const res = await sendOneApns(token, payload, jwt, 'app.sonobuddy', true);
          console.log(`APNs token ${token.slice(0, 8)}… → status=${res.status} reason=${res.reason}`);

          if (res.status === 200) {
            apnsSent++;
          } else {
            if (res.reason === 'BadDeviceToken' || res.reason === 'Unregistered') {
              await redis.del(key);
            }
            apnsFailed++;
            const reason = res.reason ?? 'unknown';
            apnsReasons[reason] = (apnsReasons[reason] ?? 0) + 1;
          }
        }
      } while (apnsCursor !== 0);
    }

    // ── 3. FCM (Android native app) ──────────────────────────────────────────
    let fcmSent = 0;
    let fcmFailed = 0;
    const fcmReasons: Record<string, number> = {};
    // Per-device results (token prefix + last check-in) so the run log can
    // show which phones were reached; tokens themselves stay private.
    const fcmDevices: { id: string; lastSeen: string | null; result: string }[] = [];
    const sa = fcmServiceAccount();
    if (sa && wants('android')) {
      const tokens: { key: string; token: string }[] = [];
      let fcmCursor = 0;
      do {
        const [nextCursor, keys] = await redis.scan(fcmCursor, { match: 'fcm:*', count: 100 });
        fcmCursor = Number(nextCursor);
        for (const key of keys) {
          const token = await redis.get<string>(key);
          if (token && allowed('android', token)) tokens.push({ key, token });
        }
      } while (fcmCursor !== 0);

      if (tokens.length > 0) {
        let accessToken: string | null = null;
        try {
          accessToken = await fcmAccessToken(sa);
        } catch (err) {
          const reason = err instanceof Error ? err.message : 'fcm-auth';
          fcmReasons[reason] = tokens.length;
          fcmFailed = tokens.length;
        }
        if (accessToken) {
          // Small parallel batches keep this inside the function's time budget.
          for (let i = 0; i < tokens.length; i += 20) {
            const batch = tokens.slice(i, i + 20);
            const results = await Promise.all(batch.map(({ token }) =>
              sendOneFcm(sa, accessToken!, token, msgFor('android', token))));
            const seen = await Promise.all(batch.map(({ token }) => redis.get<string>(`fcmseen:${token}`)));
            for (let j = 0; j < results.length; j++) {
              const res = results[j];
              fcmDevices.push({ id: batch[j].token.slice(0, 8), lastSeen: seen[j] ?? null, result: res.ok ? 'sent' : (res.reason ?? 'failed') });
              if (res.ok) { fcmSent++; continue; }
              fcmFailed++;
              const reason = res.reason ?? 'unknown';
              fcmReasons[reason] = (fcmReasons[reason] ?? 0) + 1;
              if (res.unregistered) await redis.del(batch[j].key);
            }
          }
        }
      }
    }

    // Only mark the day done if someone actually received it, so a failed
    // send (e.g. a bad APNs key) can be retried the same day.
    if (isDaily && webSent + apnsSent + fcmSent > 0) {
      await redis.set(sentKey, '1', { ex: 60 * 60 * 36 });
      // Today's openings count as seen, so tomorrow only newer ones trigger an alert.
      for (const [place, ids] of Array.from(seenToAdd)) {
        await redis.sadd(seenKey(place), ids[0], ...ids.slice(1));
        await redis.expire(seenKey(place), 60 * 60 * 24 * 60);
      }
    }

    return NextResponse.json({
      webPush: { sent: webSent, failed: webFailed },
      topic, skippedByTopic,
      apns: { sent: apnsSent, failed: apnsFailed, reasons: apnsReasons, configured: apnsConfigured, teamId: process.env.APNS_TEAM_ID ?? null },
      fcm: {
        sent: fcmSent, failed: fcmFailed, reasons: fcmReasons, configured: !!sa,
        devices: fcmDevices,
        // Recent registration problems reported by Android phones
        problems: ((await redis.lrange('fcmdiag', 0, 9)) ?? []).map((e) => (typeof e === 'string' ? JSON.parse(e) : e)),
      },
      newJobPlaces: newByLoc.size,
      jobAlertDevices: locMap.size,
      debug: { title: notifTitle },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
