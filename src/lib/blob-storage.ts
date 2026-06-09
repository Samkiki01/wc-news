import { put, list, del, head } from '@vercel/blob';
import type { NewsItem } from './types';

const NEWS_PREFIX = 'news/';
const INDEX_KEY = 'news-index.json';

/**
 * Upload a single news article to Blob storage
 */
export async function saveNewsItem(item: NewsItem): Promise<void> {
  const key = `${NEWS_PREFIX}${item.id}.json`;
  await put(key, JSON.stringify(item), {
    access: 'public',
    contentType: 'application/json',
  });
}

/**
 * Delete a news article from Blob storage
 */
export async function deleteNewsItem(id: string): Promise<void> {
  const key = `${NEWS_PREFIX}${id}.json`;
  await del(key);
}

/**
 * List all news articles from Blob storage (lightweight: reads index file)
 * Falls back to full blob listing if index doesn't exist
 */
export async function getAllNewsFromBlob(): Promise<NewsItem[]> {
  try {
    // Try to read the index first (fast path)
    const indexBlob = await list({ prefix: INDEX_KEY, limit: 1 });
    if (indexBlob.blobs.length > 0) {
      const response = await fetch(indexBlob.blobs[0].url);
      const index = await response.json() as { ids: string[]; lastUpdated: string };
      const ids = index.ids || [];

      // Fetch all articles in parallel
      const items = await Promise.all(
        ids.map(async (id) => {
          try {
            const key = `${NEWS_PREFIX}${id}.json`;
            const blobs = await list({ prefix: key, limit: 1 });
            if (blobs.blobs.length > 0) {
              const resp = await fetch(blobs.blobs[0].url);
              return (await resp.json()) as NewsItem;
            }
          } catch {
            // skip
          }
          return null;
        })
      );

      const valid = items.filter((item): item is NewsItem => item !== null);
      valid.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
      return valid;
    }
  } catch {
    // Index not found, fall through to full listing
  }

  // Full listing (slow path — list all news blobs)
  return getAllNewsFromBlobFull();
}

/**
 * Full listing: enumerate all blobs
 */
async function getAllNewsFromBlobFull(): Promise<NewsItem[]> {
  const items: NewsItem[] = [];
  let cursor: string | undefined;

  do {
    const result = await list({ prefix: NEWS_PREFIX, cursor, limit: 100 });
    const blobItems = await Promise.all(
      result.blobs
        .filter((b) => b.pathname.endsWith('.json') && b.pathname !== INDEX_KEY)
        .map(async (blob) => {
          try {
            const response = await fetch(blob.url);
            return (await response.json()) as NewsItem;
          } catch {
            return null;
          }
        })
    );

    for (const item of blobItems) {
      if (item) items.push(item);
    }

    cursor = result.cursor;
  } while (cursor);

  items.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return items;
}

/**
 * Save the news index for fast listing
 */
export async function saveNewsIndex(items: NewsItem[]): Promise<void> {
  const index = {
    ids: items.map((item) => item.id),
    lastUpdated: new Date().toISOString(),
  };
  await put(INDEX_KEY, JSON.stringify(index), {
    access: 'public',
    contentType: 'application/json',
  });
}

/**
 * Check if Blob storage is configured (has token)
 */
export function isBlobConfigured(): boolean {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}
