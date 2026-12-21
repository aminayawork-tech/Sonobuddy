'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, Tag, ArrowRight, Search } from 'lucide-react';
import { parseLocalDate } from '@/lib/date';
import type { BlogPostMeta } from '@/lib/blog';
import { searchByWords } from '@/lib/fuzzy';
import { pickAngle, type BlogAngle } from '@/lib/blogCta';

// Topic filters, from the same classifier that picks each article's app card.
const TOPICS: { id: 'all' | BlogAngle; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'registry', label: 'Registry exam prep' },
  { id: 'reference', label: 'Clinical reference' },
  { id: 'images', label: 'Scanning skills' },
  { id: 'jobs', label: 'Career' },
];
type Topic = (typeof TOPICS)[number]['id'];

function formatDate(dateStr: string) {
  return parseLocalDate(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

const SEARCH_KEY = 'sb_blog_search';
const SCROLL_KEY = 'sb_blog_scroll';

export default function BlogListClient({ posts }: { posts: BlogPostMeta[] }) {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<Topic>('all');

  // Deep link: /blog?topic=registry. The search box is kept for the visit
  // (in the URL and this tab's session), so going back to the list from an
  // article shows the same results at the same scroll position.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('topic');
    if (t && TOPICS.some((x) => x.id === t)) setTopic(t as Topic);
    let q = params.get('q');
    if (q === null) { try { q = sessionStorage.getItem(SEARCH_KEY); } catch { /* storage blocked */ } }
    if (q) setQuery(q);
    let y = 0;
    try { y = Number(sessionStorage.getItem(SCROLL_KEY)) || 0; } catch { /* ignore */ }
    if (y) requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, y)));
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { try { sessionStorage.setItem(SCROLL_KEY, String(Math.round(window.scrollY))); } catch { /* ignore */ } });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  const search = (q: string) => {
    setQuery(q);
    try { if (q) sessionStorage.setItem(SEARCH_KEY, q); else sessionStorage.removeItem(SEARCH_KEY); } catch { /* ignore */ }
    const url = new URL(window.location.href);
    if (q.trim()) url.searchParams.set('q', q); else url.searchParams.delete('q');
    window.history.replaceState(window.history.state, '', url);
  };

  const pickTopic = (t: Topic) => {
    setTopic(t);
    const url = new URL(window.location.href);
    if (t === 'all') url.searchParams.delete('topic'); else url.searchParams.set('topic', t);
    window.history.replaceState(window.history.state, '', url);
  };

  const angleOf = (p: BlogPostMeta) => pickAngle(p.title, p.tags, p.slug);
  const counts = posts.reduce<Record<string, number>>((acc, p) => {
    const a = angleOf(p);
    acc[a] = (acc[a] ?? 0) + 1;
    return acc;
  }, {});
  const inTopic = topic === 'all' ? posts : posts.filter((p) => angleOf(p) === topic);

  const q = query.trim().toLowerCase();
  const visiblePosts = q
    ? searchByWords(inTopic, q, (p) => [p.title, p.excerpt, ...p.tags], (p) => [p.title, ...p.tags])
    : inTopic;

  return (
    <>
      <div className="-mx-5 px-5 mb-5 flex gap-2 overflow-x-auto" role="tablist" aria-label="Topics">
        {TOPICS.filter((t) => t.id === 'all' || counts[t.id]).map((t) => {
          const active = topic === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => pickTopic(t.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold border transition-colors ${
                active
                  ? 'bg-gray-900 border-gray-900 text-white'
                  : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300 hover:text-gray-900'
              }`}
            >
              {t.label}
              <span className={`ml-1.5 tabular-nums ${active ? 'text-gray-300' : 'text-gray-400'}`}>
                {t.id === 'all' ? posts.length : counts[t.id]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative mb-8">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" />
        <input
          type="text"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Search articles…"
          className="w-full bg-gray-50 text-gray-700 placeholder-gray-400 text-[15px] rounded-xl pl-11 pr-4 py-3 outline-none focus:ring-2 focus:ring-sky-200 border border-gray-200"
        />
      </div>

      {visiblePosts.length === 0 ? (
        <p className="text-gray-400">
          {q ? 'No posts match your search.' : 'No posts in this topic yet.'}
        </p>
      ) : (
        <div className="space-y-6">
          {visiblePosts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="block bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-sky-200 transition-all group"
            >
              <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
                <span className="flex items-center gap-1">
                  <Calendar size={12} />
                  {formatDate(post.date)}
                </span>
                <span>·</span>
                <span>{post.author}</span>
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-sky-600 transition-colors">
                {post.title}
              </h2>
              <p className="text-gray-500 text-sm leading-relaxed mb-4">{post.excerpt}</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 flex-wrap">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 bg-sky-50 text-sky-600 text-xs font-medium px-2.5 py-1 rounded-full"
                    >
                      <Tag size={10} />
                      {tag}
                    </span>
                  ))}
                </div>
                <span className="text-sky-500 text-sm font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                  Read <ArrowRight size={14} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
