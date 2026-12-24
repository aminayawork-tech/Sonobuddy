export interface BlogFaq { q: string; a: string }

/** Splits off an optional `<!-- FAQ -->` block of `Q:` / `A:` lines at the end of a post. */
export function splitFaqs(content: string): { body: string; faqs: BlogFaq[] } {
  const [body, block = ''] = content.split('<!-- FAQ -->');
  const faqs: BlogFaq[] = [];
  let current: BlogFaq | null = null;
  for (const line of block.split('\n')) {
    const t = line.trim();
    if (t.startsWith('Q:')) { current = { q: t.slice(2).trim(), a: '' }; faqs.push(current); }
    else if (t.startsWith('A:') && current) current.a = t.slice(2).trim();
    else if (t && current && current.a) current.a += ` ${t}`;
  }
  return { body, faqs };
}
