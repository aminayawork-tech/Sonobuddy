import { handleUpload, handleUploadPresigned, type HandleUploadBody, type HandleUploadPresignedBody } from '@vercel/blob/client';
import { issueSignedToken } from '@vercel/blob';
import { NextRequest, NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'crypto';
import { blobMode, blobToken } from '@/lib/social/audio';

export const dynamic = 'force-dynamic';

const same = (a: string, b: string) => {
  const x = createHash('sha256').update(a).digest(), y = createHash('sha256').update(b).digest();
  return timingSafeEqual(x, y);
};

const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime', 'audio/mpeg', 'audio/mp4', 'audio/wav'];
const MAX = 500 * 1024 * 1024;

/**
 * Direct-from-browser uploads to Vercel Blob for the planner (finished
 * videos and your own photos/videos). The browser sends the dashboard token
 * as the client payload; only then is an upload allowed, and only for
 * images, video and audio under social/.
 *
 * Older stores sign uploads with a read-write token (client tokens); newer
 * stores use Vercel's built-in sign-in (OIDC) and presigned upload URLs.
 */
export async function POST(req: NextRequest) {
  const expected = process.env.ANALYTICS_TOKEN;
  if (!expected) return NextResponse.json({ error: 'Not configured' }, { status: 503 });
  const check = (pathname: string, clientPayload: string | null) => {
    if (!clientPayload || !same(clientPayload, expected)) throw new Error('Not allowed');
    if (!pathname.startsWith('social/') && !pathname.startsWith('blog/')) throw new Error('Not allowed');
  };
  const body = await req.json();
  try {
    if (blobMode() === 'oidc' && !blobToken()) {
      const result = await handleUploadPresigned({
        body: body as HandleUploadPresignedBody,
        request: req,
        getSignedToken: async (pathname, clientPayload) => {
          check(pathname, clientPayload);
          const token = await issueSignedToken({
            pathname, operations: ['put'], allowedContentTypes: ALLOWED, maximumSizeInBytes: MAX,
            validUntil: Date.now() + 60 * 60 * 1000,
          });
          // The token is scoped to this exact pathname, so no random suffix here: the browser
          // makes the name unique instead.
          return { token, urlOptions: { allowedContentTypes: ALLOWED, maximumSizeInBytes: MAX } };
        },
      });
      return NextResponse.json(result);
    }
    const result = await handleUpload({
      body: body as HandleUploadBody,
      request: req,
      token: blobToken(),
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        check(pathname, clientPayload);
        return { allowedContentTypes: ALLOWED, maximumSizeInBytes: MAX, addRandomSuffix: true };
      },
      onUploadCompleted: async () => { /* nothing to record */ },
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Upload failed' }, { status: 400 });
  }
}
