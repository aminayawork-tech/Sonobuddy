/**
 * Reads and updates blog articles (content/blog/<slug>.md) in the GitHub repo,
 * so the planner can edit them. Saving commits to the main branch; Vercel then
 * redeploys the site. Needs GITHUB_CONTENT_TOKEN: a fine-grained token for this
 * repository only, with "Contents: Read and write".
 */

export class GitHubError extends Error {}

const repo = () => process.env.GITHUB_CONTENT_REPO?.trim() || 'aminayawork-tech/Sonobuddy';
const branch = () => process.env.GITHUB_CONTENT_BRANCH?.trim() || 'main';
export const githubMissing = () => (process.env.GITHUB_CONTENT_TOKEN ? [] : ['GITHUB_CONTENT_TOKEN']);
export const validSlug = (s: unknown): s is string => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,150}$/.test(s);
const pathFor = (slug: string) => `content/blog/${slug}.md`;

async function gh(path: string, init?: RequestInit) {
  const res = await fetch(`https://api.github.com/repos/${repo()}/contents/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_CONTENT_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
    },
    cache: 'no-store',
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401) throw new GitHubError('GitHub didn’t accept GITHUB_CONTENT_TOKEN. Make a new token and update it in Vercel.');
  if (res.status === 403) throw new GitHubError('The GitHub token can’t change this repository. Give it “Contents: Read and write” on the Sonobuddy repo.');
  if (res.status === 404) throw new GitHubError('That article isn’t in the repository (or the token can’t see the repo).');
  if (res.status === 409) throw new GitHubError('This article changed since you opened it. Reopen it to get the latest version, then make your edit again.');
  if (!res.ok) throw new GitHubError(`GitHub error (${body.message || res.status}).`);
  return body;
}

/** The article's Markdown as it is on the main branch right now, plus its version (sha). */
export async function readArticle(slug: string): Promise<{ content: string; sha: string }> {
  const body = await gh(`${pathFor(slug)}?ref=${encodeURIComponent(branch())}`);
  return { content: Buffer.from(body.content ?? '', 'base64').toString('utf8'), sha: body.sha };
}

/** Commits the new Markdown. `sha` is the version that was opened, so two edits can't overwrite each other. */
export async function saveArticle(slug: string, content: string, sha: string, summary: string): Promise<{ sha: string; commit: string }> {
  const body = await gh(pathFor(slug), {
    method: 'PUT',
    body: JSON.stringify({
      message: `Blog: ${summary || `update ${slug}`} (edited in the planner)`,
      content: Buffer.from(content, 'utf8').toString('base64'),
      sha,
      branch: branch(),
    }),
  });
  return { sha: body.content?.sha, commit: body.commit?.html_url };
}
