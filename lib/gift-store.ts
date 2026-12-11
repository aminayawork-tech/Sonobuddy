import { redisCommand, redisPipeline } from '@/lib/redis';
import { analyticsDayKey } from '@/lib/date';

/**
 * Pool of one-time SonoBuddy AI Pro offer codes (the Pro perk), per store.
 *
 *   gift:pool:<p>     list of "CODE|YYYY-MM-DD" (expiry), handed out from the front
 *   gift:claimed:<p>  hash device id → "CODE|YYYY-MM-DD", so a phone always gets its same code
 *
 * Codes are never sent to the browser except the one claimed by that phone.
 */
export type GiftPlatform = 'ios' | 'android';
type Cfg = { url: string; token: string };

/** Stop handing out codes this many days before they expire. */
export const EXPIRY_BUFFER_DAYS = 14;

export const poolKey = (p: GiftPlatform) => `gift:pool:${p}`;
export const claimedKey = (p: GiftPlatform) => `gift:claimed:${p}`;

export function isPlatform(v: unknown): v is GiftPlatform {
  return v === 'ios' || v === 'android';
}

/** Last day a code may still be handed out, as YYYY-MM-DD. */
function cutoff(): string {
  return analyticsDayKey(Date.now() + EXPIRY_BUFFER_DAYS * 86_400_000);
}

const usable = (entry: string) => (entry.split('|')[1] ?? '') >= cutoff();

/** Drop codes at the front of the pool that are too close to expiring. */
export async function purgeExpiring(cfg: Cfg, p: GiftPlatform): Promise<number> {
  let dropped = 0;
  for (let i = 0; i < 1000; i++) {
    const head = await redisCommand(cfg, ['LINDEX', poolKey(p), '0']);
    if (typeof head !== 'string' || usable(head)) break;
    await redisCommand(cfg, ['LPOP', poolKey(p)]);
    dropped++;
  }
  return dropped;
}

export async function available(cfg: Cfg, p: GiftPlatform): Promise<number> {
  await purgeExpiring(cfg, p);
  return Number(await redisCommand(cfg, ['LLEN', poolKey(p)])) || 0;
}

/** The phone's code: its earlier one if it has one, otherwise the next free one. */
export async function claim(cfg: Cfg, p: GiftPlatform, device: string): Promise<{ code: string; expires: string } | null> {
  const prior = await redisCommand(cfg, ['HGET', claimedKey(p), device]);
  if (typeof prior === 'string') {
    const [code, expires] = prior.split('|');
    return { code, expires };
  }
  await purgeExpiring(cfg, p);
  const entry = await redisCommand(cfg, ['LPOP', poolKey(p)]);
  if (typeof entry !== 'string') return null;
  // HSETNX: if this phone claimed in parallel, keep its first code and put
  // this one back so it isn't lost.
  const set = await redisCommand(cfg, ['HSETNX', claimedKey(p), device, entry]);
  if (Number(set) !== 1) {
    await redisCommand(cfg, ['LPUSH', poolKey(p), entry]);
    const again = String(await redisCommand(cfg, ['HGET', claimedKey(p), device]));
    const [code, expires] = again.split('|');
    return { code, expires };
  }
  const [code, expires] = entry.split('|');
  return { code, expires };
}

/** Upload: append codes with their expiry, skipping any already pooled or claimed. */
export async function addCodes(cfg: Cfg, p: GiftPlatform, codes: string[], expires: string): Promise<{ added: number; skipped: number }> {
  const [poolRaw, claimedRaw] = await redisPipeline(cfg, [
    ['LRANGE', poolKey(p), '0', '-1'],
    ['HVALS', claimedKey(p)],
  ]);
  const known = new Set(
    [...(Array.isArray(poolRaw) ? poolRaw : []), ...(Array.isArray(claimedRaw) ? claimedRaw : [])]
      .map((e) => String(e).split('|')[0])
  );
  const fresh = Array.from(new Set(codes)).filter((c) => !known.has(c));
  for (let i = 0; i < fresh.length; i += 200) {
    await redisCommand(cfg, ['RPUSH', poolKey(p), ...fresh.slice(i, i + 200).map((c) => `${c}|${expires}`)]);
  }
  return { added: fresh.length, skipped: codes.length - fresh.length };
}

export async function stats(cfg: Cfg, p: GiftPlatform) {
  await purgeExpiring(cfg, p);
  const [left, claimed, head, tail] = await redisPipeline(cfg, [
    ['LLEN', poolKey(p)],
    ['HLEN', claimedKey(p)],
    ['LINDEX', poolKey(p), '0'],
    ['LINDEX', poolKey(p), '-1'],
  ]);
  const exp = (e: unknown) => (typeof e === 'string' ? e.split('|')[1] ?? null : null);
  return {
    left: Number(left) || 0,
    claimed: Number(claimed) || 0,
    soonestExpiry: exp(head),
    latestExpiry: exp(tail),
  };
}
