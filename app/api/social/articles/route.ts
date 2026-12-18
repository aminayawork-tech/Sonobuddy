import { NextRequest, NextResponse } from 'next/server';
import matter from 'gray-matter';
import { gate, noStore } from '@/lib/social/gate';
import { GitHubError, githubMissing, readArticle, saveArticle, validSlug } from '@/lib/githubContent';

export const dynamic = 'force-dynamic';

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

/** Open an article for editing: ?slug=… */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const missing = githubMissing();
  if (missing.length) return NextResponse.json({ configured: false, missing }, { headers: noStore });
  const slug = req.nextUrl.searchParams.get('slug');
  if (!validSlug(slug)) return fail('Bad article');
  try {
    return NextResponse.json({ configured: true, ...(await readArticle(slug)) }, { headers: noStore });
  } catch (e) {
    return fail(e instanceof GitHubError ? e.message : 'Couldn’t reach GitHub.', 502);
  }
}

/** Save an article: {slug, content, sha, summary}. Commits to the main branch; the site redeploys. */
export async function POST(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  if (githubMissing().length) return fail('Add GITHUB_CONTENT_TOKEN in Vercel first.', 503);
  let b: { slug?: unknown; content?: unknown; sha?: unknown; summary?: unknown };
  try { b = await req.json(); } catch { return fail('Bad request'); }
  if (!validSlug(b.slug) || typeof b.content !== 'string' || typeof b.sha !== 'string') return fail('Bad request');
  if (b.content.length > 300_000) return fail('That article is too long.');
  // Never publish a file the blog can't read: the front matter must parse and keep a title and date.
  try {
    const { data } = matter(b.content);
    if (!data.title || !data.date) return fail('The article needs its title and date at the top (between the --- lines).');
  } catch {
    return fail('The top section (between the --- lines) has a formatting error. Check quotes and colons.');
  }
  try {
    const summary = typeof b.summary === 'string' ? b.summary.replace(/\s+/g, ' ').slice(0, 80) : '';
    const out = await saveArticle(b.slug, b.content.replace(/\r\n/g, '\n'), b.sha, summary);
    return NextResponse.json({ ok: true, ...out }, { headers: noStore });
  } catch (e) {
    return fail(e instanceof GitHubError ? e.message : 'Couldn’t save to GitHub.', 502);
  }
}
