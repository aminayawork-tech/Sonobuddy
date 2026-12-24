'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { splitFaqs } from '@/lib/faqs';
import ArticleImage from '@/components/ArticleImage';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import SonoPassCard from '@/components/SonoPassCard';
import { isRegistryTopic } from '@/lib/sonopass';
import { parseLocalDate } from '@/lib/date';
import type { Article } from '@/lib/articles-data';
import type { RelatedArticle } from '@/lib/related-articles';

const PROSE_CLASSES = `
  prose prose-slate max-w-none
  prose-headings:font-black prose-headings:tracking-tight prose-headings:text-slate-900
  prose-h2:text-[20px] prose-h2:mt-8 prose-h2:mb-3 prose-h2:pb-2 prose-h2:border-b prose-h2:border-slate-100
  prose-h3:text-[17px] prose-h3:mt-6 prose-h3:mb-2
  prose-p:text-slate-600 prose-p:leading-relaxed prose-p:text-[15px]
  prose-a:text-sky-500 prose-a:no-underline
  prose-strong:text-slate-900 prose-strong:font-semibold
  prose-ul:text-slate-600 prose-ul:my-3 prose-ul:space-y-1
  prose-ol:text-slate-600 prose-ol:my-3 prose-ol:space-y-1
  prose-li:text-[14px] prose-li:leading-relaxed
  prose-table:text-[13px] prose-table:w-full
  prose-thead:bg-slate-50
  prose-th:text-slate-900 prose-th:font-semibold prose-th:px-3 prose-th:py-2
  prose-td:text-slate-600 prose-td:px-3 prose-td:py-2
  prose-blockquote:border-l-4 prose-blockquote:border-sky-400 prose-blockquote:bg-sky-50 prose-blockquote:rounded-r-xl prose-blockquote:px-4 prose-blockquote:py-3 prose-blockquote:not-italic
  prose-hr:border-slate-100 prose-hr:my-6
`;

function ArticleBody({ content }: { content: string }) {
  return (
    <div className={PROSE_CLASSES}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Wide tables get their own horizontal scroll so they
          // never force the whole page to scroll sideways.
          table: ({ ...props }) => (
            <div className="overflow-x-auto">
              <table {...props} />
            </div>
          ),
          img: ({ src, alt, title }) => (
            <ArticleImage src={typeof src === 'string' ? src : undefined} alt={alt} title={title} />
          ),
          a: ({ href, children }) => <ArticleLink href={href}>{children}</ArticleLink>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

/**
 * Links inside article text. Articles are written for the website, where
 * other articles live at /blog/<slug>, but the app has no /blog pages (they
 * aren't in the iPhone bundle), so those links opened a "Not found" page.
 * Article links go to the in-app reader at /articles/<slug>/, other app
 * pages navigate in place, and outside sites open in the browser.
 */
function appHref(href: string): string | null {
  const own = href.replace(/^https?:\/\/(www\.)?sonobuddy\.com/, '');
  if (!own.startsWith('/')) return null;
  const article = own.match(/^\/(?:blog|articles)\/([^/?#]+)\/?(#.*)?$/);
  if (article) return `/articles/${article[1]}/${article[2] ?? ''}`;
  const [rest, hash = ''] = own.split('#');
  const [path, query = ''] = rest.split('?');
  // Pages need the trailing slash the static export uses; files don't.
  const isFile = /\.[a-z0-9]+$/i.test(path);
  const clean = isFile || path.endsWith('/') ? path : `${path}/`;
  return `${clean}${query ? `?${query}` : ''}${hash ? `#${hash}` : ''}`;
}

function ArticleLink({ href, children }: { href?: string; children: React.ReactNode }) {
  const inApp = href ? appHref(href) : null;
  if (inApp) return <Link href={inApp}>{children}</Link>;
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

/**
 * The article's YouTube video. On the website and Android (a real web
 * address) YouTube is embedded directly. The iPhone app's pages load from
 * the app itself, which YouTube refuses to embed for, so there it embeds
 * sonobuddy.com's small player page instead (public/embed/youtube.html).
 */
function ArticleVideo({ id, title }: { id: string; title: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    const web = location.protocol === 'https:' || location.protocol === 'http:';
    setSrc(web
      ? `https://www.youtube.com/embed/${id}?rel=0&playsinline=1`
      : `https://www.sonobuddy.com/embed/youtube.html?v=${id}`);
  }, [id]);
  return (
    <figure className="mb-7">
      <div className="relative w-full overflow-hidden rounded-2xl bg-black shadow-sm" style={{ aspectRatio: '16 / 9' }}>
        {src && (
          <iframe
            src={src}
            title={title || 'Video'}
            loading="lazy"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="absolute inset-0 w-full h-full border-0"
          />
        )}
      </div>
      <figcaption className="mt-2 text-[12px] text-slate-400">
        Watch: {title} · <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" className="text-sky-500 font-semibold">Open in YouTube</a>
      </figcaption>
    </figure>
  );
}

function formatDateLong(dateStr: string) {
  return parseLocalDate(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

export default function ArticleDetailClient({ article, related = [] }: { article: Article; related?: RelatedArticle[] }) {
  // Posts end with a `<!-- FAQ -->` block of Q:/A: lines; show it as a
  // proper section (as on the website) instead of raw text.
  const { body, faqs } = splitFaqs(article.content);
  return (
    <div className="min-h-screen bg-white pb-nav">

      <div className="bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 pt-14 pb-3 sticky top-0 z-10">
        <Link href="/articles" className="inline-flex items-center gap-1 text-sky-500 text-sm font-semibold">
          <ChevronLeft size={16} strokeWidth={2.5} />
          Articles
        </Link>
      </div>

      <div className="px-5 pt-6 pb-8">
        <div className="flex items-center gap-1.5 mb-3">
          <Calendar size={12} className="text-slate-400" />
          <span className="text-[12px] text-slate-400">{formatDateLong(article.date)}</span>
        </div>

        <h1 className="text-[24px] font-black tracking-tight text-slate-900 leading-tight mb-3">
          {article.title}
        </h1>
        <p className="text-[15px] text-slate-500 leading-relaxed mb-5 border-b border-slate-100 pb-5">
          {article.excerpt}
        </p>

        {article.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-6">
            {article.tags.map((tag) => (
              <span key={tag} className="bg-sky-50 text-sky-600 text-[10px] font-semibold px-2.5 py-1 rounded-full">
                {tag}
              </span>
            ))}
          </div>
        )}

        {article.youtube && <ArticleVideo id={article.youtube.id} title={article.youtube.title} />}

        {/* Articles are free for everyone. */}
        <ArticleBody content={body} />

        {faqs.length > 0 && (
          <section className="mt-10">
            <h2 className="text-[19px] font-black tracking-tight text-slate-900 pb-2.5 mb-1 border-b border-slate-100">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-slate-100">
              {faqs.map((f) => (
                <div key={f.q} className="py-4">
                  <h3 className="font-bold text-slate-900 text-[15px] leading-snug">{f.q}</h3>
                  <p className="mt-1.5 text-[15px] text-slate-600 leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {isRegistryTopic(article.title, article.tags) && (
          <div className="mt-10">
            <SonoPassCard placement="article" />
          </div>
        )}

        {related.length > 0 && (
          <section className="mt-10 pt-8 border-t border-slate-100">
            <p className="text-[11px] font-bold text-sono-muted uppercase tracking-widest mb-3">Keep reading</p>
            <div className="space-y-3">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/articles/${r.slug}`}
                  className="card card-press flex items-start justify-between gap-3 px-4 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Calendar size={11} className="text-slate-400 shrink-0" />
                      <span className="text-[11px] text-slate-400">{formatDateLong(r.date)}</span>
                    </div>
                    <p className="text-[15px] font-bold text-slate-900 leading-snug mb-1 line-clamp-2">{r.title}</p>
                    <p className="text-[13px] text-slate-500 leading-relaxed line-clamp-2">{r.excerpt}</p>
                  </div>
                  <ChevronRight size={16} className="text-slate-300 shrink-0 mt-1" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
