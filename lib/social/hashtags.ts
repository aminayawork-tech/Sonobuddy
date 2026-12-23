/** TikTok allows at most 5 hashtags on a post. */
export const TIKTOK_MAX_TAGS = 5;

// Built at runtime: the project's TypeScript target doesn't allow the u flag in literals.
const tagRe = () => new RegExp('(^|\\s)#[\\p{L}\\p{N}_]+', 'gu');

/** Keep the first `max` hashtags (in the order they appear) and drop the rest, tidying the spaces they leave. */
export function limitHashtags(text: string, max = TIKTOK_MAX_TAGS): string {
  let n = 0;
  return text
    .replace(tagRe(), (m) => (++n <= max ? m : ''))
    .replace(/[ \t]+$/gm, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const countHashtags = (text: string) => (text.match(tagRe()) ?? []).length;
