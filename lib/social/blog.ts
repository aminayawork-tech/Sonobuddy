/** Articles on the blog (content/blog), as the planner's Blog tab shows them. */
export type BlogApp = 'reference' | 'prep' | 'ai';

export interface PublishedPost { slug: string; title: string; date: string; tags: string[]; app: BlogApp }
