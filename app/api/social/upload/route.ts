import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextRequest, NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'crypto';
import { blobToken } from '@/lib/social/audio';

export const dynamic = 'force-dynamic';

const same = (a: string, b: string) => {
  const x = createHash('sha256').update(a).digest(), y = createHash('sha256').update(b).digest();
  return timingSafeEqual(x, y);
};

/**
 * Direct-from-browser uploads to Vercel Blob for the planner (finished
 * videos and your own photos/videos). The browser sends the dashboard token
 * as the client payload; only then is an upload token issued, and only for
 * images, video and audio under social/.
 */
export async function POST(req: NextRequest) {
  const expected = process.env.ANALYTICS_TOKEN;
  if (!expected) return NextResponse.json({ error: 'Not configured' }, { status: 503 });
  const body = (await req.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request: req,
      token: blobToken(),
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!clientPayload || !same(clientPayload, expected)) throw new Error('Not allowed');
        if (!pathname.startsWith('social/')) throw new Error('Not allowed');
        return {
          allowedContentTypes: ['image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime', 'audio/mpeg', 'audio/mp4', 'audio/wav'],
          maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => { /* nothing to record */ },
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Upload failed' }, { status: 400 });
  }
}
