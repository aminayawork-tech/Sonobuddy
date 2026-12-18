import { createSign } from 'crypto';

/**
 * Access tokens for Google APIs through the planner's service account
 * (GSC_SERVICE_ACCOUNT_EMAIL + GSC_PRIVATE_KEY), one per scope, cached
 * until shortly before they expire.
 */

export class GoogleError extends Error {}

const cache = new Map<string, { token: string; until: number }>();
const b64url = (s: string | Buffer) => Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

export const serviceAccountMissing = () => ['GSC_SERVICE_ACCOUNT_EMAIL', 'GSC_PRIVATE_KEY'].filter((k) => !process.env[k]);
export const serviceAccountEmail = () => process.env.GSC_SERVICE_ACCOUNT_EMAIL?.trim() ?? '';

export async function googleToken(scope: string): Promise<string> {
  const hit = cache.get(scope);
  if (hit && hit.until > Date.now()) return hit.token;
  const email = serviceAccountEmail();
  // Vercel stores the key's line breaks as "\n" text when pasted from the JSON file.
  const key = (process.env.GSC_PRIVATE_KEY ?? '').replace(/\\n/g, '\n').replace(/^"|"$/g, '');
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(JSON.stringify({ iss: email, scope, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  let sig: string;
  try { sig = b64url(createSign('RSA-SHA256').update(`${head}.${claim}`).sign(key)); }
  catch { throw new GoogleError('The private key couldn’t be read. Paste the whole "private_key" value from the JSON file, including the BEGIN and END lines.'); }
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` }),
    cache: 'no-store',
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) throw new GoogleError(`Google sign-in failed (${body.error_description || body.error || res.status}). Check the service account email and key.`);
  cache.set(scope, { token: body.access_token, until: Date.now() + 50 * 60 * 1000 });
  return body.access_token as string;
}

/** Google's message for a failed API call, and whether the API is switched off in the Cloud project. */
export function googleFailure(out: { error?: { message?: string; details?: unknown } }) {
  const message = typeof out.error?.message === 'string' ? out.error.message : '';
  const disabled = /has not been used|is disabled|SERVICE_DISABLED|accessNotConfigured/i.test(message + JSON.stringify(out.error?.details ?? ''));
  return { message, disabled };
}
