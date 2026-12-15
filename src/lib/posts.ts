import { getCollection, type CollectionEntry } from 'astro:content';

export type PostView = 'present' | 'archive';

export async function getVisiblePosts(view: PostView): Promise<CollectionEntry<'posts'>[]> {
  const wantsArchived = view === 'archive';
  return getCollection('posts', (post) => !post.data.draft && post.data.archived === wantsArchived);
}

export function isArchivePath(pathname: string): boolean {
  return pathname === '/archives' || pathname.startsWith('/archives/');
}
