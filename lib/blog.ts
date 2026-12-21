import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const BLOG_DIR = path.join(process.cwd(), 'content/blog');

export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  author: string;
  tags: string[];
  content: string;
  /** Full <title> for search results, when it should differ from the headline. */
  metaTitle?: string;
  /** A YouTube video shown under the intro, with VideoObject structured data. */
  youtube?: BlogVideo;
  /** Questions and answers from a trailing `<!-- FAQ -->` block (Q: / A: lines). */
  faqs: BlogFaq[];
}

export interface BlogFaq { q: string; a: string }
export interface BlogVideo { id: string; title: string; uploadDate: string; description?: string }

function cleanVideo(v: unknown): BlogVideo | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  if (typeof o.id !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(o.id) || typeof o.title !== 'string' || typeof o.uploadDate !== 'string') return undefined;
  return { id: o.id, title: o.title, uploadDate: o.uploadDate, description: typeof o.description === 'string' ? o.description : undefined };
}

/** Splits off an optional `<!-- FAQ -->` block of `Q:` / `A:` lines at the end of a post. */
function splitFaqs(content: string): { body: string; faqs: BlogFaq[] } {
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

export interface BlogPostMeta extends Omit<BlogPost, 'content' | 'metaTitle' | 'faqs' | 'youtube'> {}

function ensureBlogDir() {
  if (!fs.existsSync(BLOG_DIR)) {
    fs.mkdirSync(BLOG_DIR, { recursive: true });
  }
}

function readAllPosts(): BlogPostMeta[] {
  ensureBlogDir();
  const today = new Date().toISOString().slice(0, 10);
  const files = fs.readdirSync(BLOG_DIR).filter((f) => f.endsWith('.md'));

  return files.map((file) => {
    const slug = file.replace(/\.md$/, '');
    const raw = fs.readFileSync(path.join(BLOG_DIR, file), 'utf8');
    const { data } = matter(raw);

    return {
      slug,
      title: data.title ?? 'Untitled',
      date: data.date ?? today,
      excerpt: data.excerpt ?? '',
      author: data.author ?? 'SonoBuddy Team',
      tags: data.tags ?? [],
    } as BlogPostMeta;
  });
}

export function getAllPosts(): BlogPostMeta[] {
  const today = new Date().toISOString().slice(0, 10);
  return readAllPosts()
    .filter((p) => p.date <= today)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

// Used by generateStaticParams — pre-renders ALL slugs so future articles
// are already in the iOS bundle and go live as their date arrives.
export function getAllPostSlugs(): BlogPostMeta[] {
  return readAllPosts();
}

export function getPostBySlug(slug: string): BlogPost | null {
  ensureBlogDir();
  const filePath = path.join(BLOG_DIR, `${slug}.md`);
  if (!fs.existsSync(filePath)) return null;

  const raw = fs.readFileSync(filePath, 'utf8');
  const { data, content: rawContent } = matter(raw);
  const { body: content, faqs } = splitFaqs(rawContent);

  return {
    slug,
    title: data.title ?? 'Untitled',
    date: data.date ?? new Date().toISOString().slice(0, 10),
    excerpt: data.excerpt ?? '',
    author: data.author ?? 'SonoBuddy Team',
    tags: data.tags ?? [],
    content,
    metaTitle: data.metaTitle,
    youtube: cleanVideo(data.youtube),
    faqs,
  };
}
