import { getAllPostSlugs } from '@/lib/blog';
import { pickAngle } from '@/lib/blogCta';
import type { PublishedPost } from '@/lib/social/blog';
import PlannerClient from './PlannerClient';

/**
 * Content planner (owner-only). The list of articles already on the blog is
 * read at build time, so it matches what's deployed, including posts dated in
 * the future, which go live on their own on that day.
 */
export default function PlannerPage() {
  const published: PublishedPost[] = getAllPostSlugs().map((p) => {
    const angle = pickAngle(p.title, p.tags, p.slug);
    return { slug: p.slug, title: p.title, date: p.date, tags: p.tags, app: angle === 'registry' ? 'prep' : angle === 'images' ? 'ai' : 'reference' };
  });
  return <PlannerClient published={published} />;
}
