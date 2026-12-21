import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ArticleImage from '@/components/ArticleImage';
import { getPostBySlug, getAllPostSlugs } from '@/lib/blog';
import { parseLocalDate } from '@/lib/date';
import { Calendar, ArrowLeft, Tag } from 'lucide-react';
import { BlogCtaCard, BlogStickyBar } from '@/components/BlogAppCta';
import { blogCta } from '@/lib/blogCta';
import { splitQuiz, quizIds } from '@/lib/blogQuiz';
import { QuizProvider, QuizBlock } from '@/components/BlogQuiz';

interface Props {
  params: { slug: string };
}

export async function generateStaticParams() {
  return getAllPostSlugs().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getPostBySlug(params.slug);
  if (!post) return {};
  return {
    title: post.metaTitle ? { absolute: post.metaTitle } : post.title,
    description: post.excerpt,
    // Apple's Smart App Banner in iPhone Safari, for the app this article promotes.
    itunes: { appId: blogCta(post.title, post.tags, post.slug).iosAppId },
    keywords: post.tags,
    alternates: {
      canonical: `https://www.sonobuddy.com/blog/${post.slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      publishedTime: post.date,
      authors: [post.author],
      url: `https://www.sonobuddy.com/blog/${post.slug}`,
      siteName: 'SonoBuddy',
      tags: post.tags,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
    },
  };
}

function formatDate(dateStr: string) {
  return parseLocalDate(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function BlogPostPage({ params }: Props) {
  const post = getPostBySlug(params.slug);
  if (!post) notFound();

  // The app this article promotes (see lib/blogCta.ts), shown after the
  // first section, at the end, and in a bar on phones.
  const cta = blogCta(post.title, post.tags, post.slug);
  // Split after the first section so the in-article card lands once the
  // reader is engaged, not before they've read anything.
  const first = post.content.indexOf('\n## ');
  const second = first >= 0 ? post.content.indexOf('\n## ', first + 1) : -1;
  const intro = second > 0 ? post.content.slice(0, second) : post.content;
  const rest = second > 0 ? post.content.slice(second) : '';

  // Practice questions (```quiz blocks), numbered across the whole post.
  const introParts = splitQuiz(intro, post.slug);
  const restParts = splitQuiz(rest, post.slug, quizIds(intro).length);
  const lastQuiz = [...introParts, ...restParts].filter((p) => p.type === 'quiz').pop();
  const renderParts = (parts: typeof introParts) =>
    parts.map((p, i) =>
      p.type === 'markdown' ? (
        <div key={i}>{renderMarkdown(p.markdown)}</div>
      ) : (
        <QuizBlock key={i} questions={p.questions} start={p.start} showScore={p === lastQuiz} slug={post.slug} />
      ),
    );
  const correct = Object.fromEntries(
    [...introParts, ...restParts].flatMap((p) => (p.type === 'quiz' ? p.questions.map((q) => [q.id, q.correctAnswer]) : [])),
  );

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    author: {
      '@type': 'Organization',
      name: 'SonoBuddy',
      url: 'https://www.sonobuddy.com',
    },
    publisher: {
      '@type': 'Organization',
      name: 'SonoBuddy',
      url: 'https://www.sonobuddy.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.sonobuddy.com/icons/icon-512.png',
      },
    },
    datePublished: post.date,
    dateModified: post.date,
    url: `https://www.sonobuddy.com/blog/${post.slug}`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://www.sonobuddy.com/blog/${post.slug}`,
    },
    keywords: post.tags.join(', '),
    about: {
      '@type': 'MedicalSpecialty',
      name: 'Sonography / Diagnostic Ultrasound',
    },
  };
  const v = post.youtube;
  const videoLd = v && {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: v.title,
    description: v.description ?? post.excerpt,
    thumbnailUrl: [`https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`],
    uploadDate: v.uploadDate,
    embedUrl: `https://www.youtube.com/embed/${v.id}`,
    contentUrl: `https://www.youtube.com/watch?v=${v.id}`,
    publisher: { '@type': 'Organization', name: 'SonoBuddy', url: 'https://www.sonobuddy.com' },
  };
  const ldList: object[] = [articleLd];
  if (videoLd) ldList.push(videoLd);
  const jsonLd = post.faqs.length
    ? [
        ...ldList,
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: post.faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ]
    : ldList.length > 1 ? ldList : articleLd;

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <SiteHeader />

      <main className="pt-24 pb-20 px-5">
        <div className="max-w-3xl mx-auto">

          {/* Back */}
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-sky-500 transition-colors mb-8"
          >
            <ArrowLeft size={14} />
            All posts
          </Link>

          {/* Meta */}
          <div className="mb-8">
            <div className="flex items-center gap-3 text-xs text-gray-400 mb-4">
              <span className="flex items-center gap-1">
                <Calendar size={12} />
                {formatDate(post.date)}
              </span>
              <span>·</span>
              <span>{post.author}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-900 mb-4 leading-tight">
              {post.title}
            </h1>
            <p className="text-gray-500 text-lg leading-relaxed mb-5">{post.excerpt}</p>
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
          </div>

          <hr className="border-gray-100 mb-8" />

          {v && (
            <figure className="mb-10">
              <div className="relative w-full overflow-hidden rounded-2xl bg-black shadow-md" style={{ aspectRatio: '16 / 9' }}>
                <iframe
                  src={`https://www.youtube.com/embed/${v.id}?rel=0`}
                  title={v.title}
                  loading="lazy"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="absolute inset-0 w-full h-full border-0"
                />
              </div>
              <figcaption className="mt-2 text-sm text-gray-400">Watch: {v.title}</figcaption>
            </figure>
          )}

          {/* Content */}
          <div className="prose prose-gray prose-lg max-w-none
            prose-headings:font-black prose-headings:tracking-tight prose-headings:text-gray-900
            prose-h2:text-2xl prose-h2:mt-12 prose-h2:mb-5 prose-h2:pb-3 prose-h2:border-b prose-h2:border-gray-100
            prose-h3:text-xl prose-h3:mt-10 prose-h3:mb-4
            prose-p:text-gray-600 prose-p:leading-[1.85] prose-p:text-[17px]
            prose-a:text-sky-500 prose-a:no-underline hover:prose-a:underline
            prose-strong:text-gray-900 prose-strong:font-semibold
            prose-ul:text-gray-600 prose-ul:my-5 prose-ul:space-y-2
            prose-ol:text-gray-600 prose-ol:my-5 prose-ol:space-y-2
            prose-li:text-[16px] prose-li:leading-relaxed
            prose-table:text-sm prose-table:w-full
            prose-thead:bg-gray-50
            prose-th:text-gray-900 prose-th:font-semibold prose-th:px-4 prose-th:py-3
            prose-td:text-gray-600 prose-td:px-4 prose-td:py-3
            prose-blockquote:border-l-4 prose-blockquote:border-sky-400 prose-blockquote:bg-sky-50 prose-blockquote:rounded-r-xl prose-blockquote:px-5 prose-blockquote:py-4 prose-blockquote:text-gray-600 prose-blockquote:not-italic
            prose-code:text-sky-600 prose-code:bg-sky-50 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:font-medium prose-code:before:content-none prose-code:after:content-none
            prose-hr:border-gray-200 prose-hr:my-10
            prose-img:rounded-2xl prose-img:shadow-md
          ">
            <QuizProvider correct={correct}>
              {renderParts(introParts)}
              {rest && <BlogCtaCard cta={cta} placement="inline" slug={post.slug} />}
              {rest && renderParts(restParts)}
            </QuizProvider>
          </div>

          {post.faqs.length > 0 && (
            <section className="mt-14">
              <h2 className="text-2xl font-black tracking-tight text-gray-900 pb-3 mb-2 border-b border-gray-100">
                Frequently asked questions
              </h2>
              <div className="divide-y divide-gray-100">
                {post.faqs.map((f) => (
                  <div key={f.q} className="py-5">
                    <h3 className="font-bold text-gray-900 text-[17px]">{f.q}</h3>
                    <p className="mt-2 text-gray-600 leading-relaxed">{f.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* App for this article's topic */}
          <BlogCtaCard cta={cta} placement="end" slug={post.slug} />
        </div>
      </main>

      <BlogStickyBar cta={cta} />

      {/* Leave room for the mobile sticky app bar */}
      <div className="pb-20 sm:pb-0">
        <SiteFooter />
      </div>
    </div>
  );
}

function renderMarkdown(text: string) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        // Wide tables get their own horizontal scroll so they never
        // force the whole page to scroll sideways.
        table: ({ ...props }) => (
          <div className="overflow-x-auto">
            <table {...props} />
          </div>
        ),
        img: ({ src, alt, title }) => (
          <ArticleImage src={typeof src === 'string' ? src : undefined} alt={alt} title={title} />
        ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}
