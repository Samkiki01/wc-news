import fs from 'fs';
import path from 'path';
import type { NewsItem, Category } from './types';
import { isBlobConfigured, getAllNewsFromBlob } from './blob-storage';

const DATA_DIR = path.join(process.cwd(), 'data', 'news');

// ---------- Filesystem fallback (local dev) ----------

function getAllNewsFromFS(): NewsItem[] {
  if (!fs.existsSync(DATA_DIR)) return [];

  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'));
  const items: NewsItem[] = [];

  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(DATA_DIR, file), 'utf-8');
      const item = JSON.parse(raw) as NewsItem;
      items.push(item);
    } catch {
      // Skip malformed files
    }
  }

  items.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return items;
}

// ---------- Unified API (async — works with Blob and FS) ----------

let _cachedNews: NewsItem[] | null = null;
let _cacheTime = 0;
const CACHE_TTL = 60_000; // 1 minute in-memory cache

async function resolveAllNews(): Promise<NewsItem[]> {
  // Use in-memory cache for repeated calls within the same request or build
  const now = Date.now();
  if (_cachedNews && now - _cacheTime < CACHE_TTL) {
    return _cachedNews;
  }

  let items: NewsItem[];
  if (isBlobConfigured()) {
    try {
      items = await getAllNewsFromBlob();
    } catch (err) {
      console.warn('Blob read failed, falling back to filesystem:', err);
      items = getAllNewsFromFS();
    }
  } else {
    items = getAllNewsFromFS();
  }

  _cachedNews = items;
  _cacheTime = now;
  return items;
}

/** Clear cache (call after writing new data via cron) */
export function clearNewsCache(): void {
  _cachedNews = null;
  _cacheTime = 0;
}

export async function getAllNews(): Promise<NewsItem[]> {
  return resolveAllNews();
}

export async function getNewsBySlug(slug: string): Promise<NewsItem | null> {
  const all = await resolveAllNews();
  return all.find((item) => item.slug === slug) || null;
}

export async function getNewsByCategory(category: Category): Promise<NewsItem[]> {
  const all = await resolveAllNews();
  return all.filter((item) => item.category === category);
}

export async function getRelatedNews(item: NewsItem, limit: number = 4): Promise<NewsItem[]> {
  const all = await resolveAllNews();
  return all
    .filter((n) => n.id !== item.id)
    .filter((n) => n.category === item.category || n.tags.some((t) => item.tags.includes(t)))
    .slice(0, limit);
}

export async function getLatestNews(limit: number = 20): Promise<NewsItem[]> {
  const all = await resolveAllNews();
  return all.slice(0, limit);
}

export async function getAllTags(): Promise<{ tag: string; count: number }[]> {
  const all = await resolveAllNews();
  const tagMap = new Map<string, number>();
  for (const item of all) {
    for (const tag of item.tags) {
      tagMap.set(tag, (tagMap.get(tag) || 0) + 1);
    }
  }
  return Array.from(tagMap.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
}

export async function searchNews(query: string): Promise<NewsItem[]> {
  const all = await resolveAllNews();
  const q = query.toLowerCase();
  return all.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q))
  );
}

export async function getAllSlugs(): Promise<string[]> {
  const all = await resolveAllNews();
  return all.map((item) => item.slug);
}
