/**
 * Google Play opens every new Android build on its own test phones (Firebase
 * Test Lab) and taps every button, which looked like real visits and failed
 * purchases. Google publishes the addresses those phones use, so their events
 * can be kept apart from real people's. The address is only compared, never stored.
 *
 * Source: https://firebase.google.com/docs/test-lab/android/get-started#ip-blocks
 * (checked Dec 31, 2026; Google updates it about once a year).
 */
const V4: string[] = [
  // Physical and Arm virtual devices. 70.32.128.0/19 and 108.177.6.0/23 also
  // cover the smaller blocks Google lists inside them.
  '70.32.128.0/19', '108.177.6.0/23', '108.177.18.192/26', '108.177.24.160/27', '108.177.25.128/27',
  '108.177.26.128/26', '108.177.29.0/27', '108.177.29.64/27', '108.177.29.192/26', '108.177.31.160/27',
  '172.217.120.64/26', '172.217.120.128/26', '199.36.156.8/29', '199.36.156.16/28', '209.85.131.0/27',
  // Other virtual devices
  '34.68.194.64/29', '34.69.234.64/29', '34.73.34.72/29', '34.73.178.72/29', '34.74.10.72/29',
  '34.136.2.136/29', '34.136.50.136/29', '34.145.234.144/29', '35.192.160.56/29', '35.196.166.80/29',
  '35.196.169.240/29', '35.203.128.0/28', '35.234.176.160/28', '35.243.2.0/27', '35.245.243.240/29',
  '199.192.115.0/30', '199.192.115.8/30', '199.192.115.16/29',
];
// All of Google's IPv6 blocks are /48, so the first three groups identify them.
const V6 = new Set(['1008', '1018', '1019', '101d', '101e', '1020', '1022', '1031', '1037', '1038', '103a'].map((g) => `2001:4860:${g}`));

function v4ToInt(ip: string): number | null {
  const p = ip.split('.');
  if (p.length !== 4) return null;
  let n = 0;
  for (const part of p) {
    if (!/^\d{1,3}$/.test(part) || Number(part) > 255) return null;
    n = n * 256 + Number(part);
  }
  return n;
}

const RANGES = V4.map((cidr) => {
  const [base, bits] = cidr.split('/');
  const start = v4ToInt(base)!;
  return [start, start + 2 ** (32 - Number(bits)) - 1] as const;
});

export function isGoogleTestDevice(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/, '');
  const n = v4ToInt(ip);
  if (n !== null) return RANGES.some(([lo, hi]) => n >= lo && n <= hi);
  return V6.has(ip.split(':').slice(0, 3).join(':'));
}
