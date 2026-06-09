import fs from 'fs';
import path from 'path';
import type { NewsItem, Category } from './types';

const DATA_DIR = path.join(process.cwd(), 'data', 'news');

export function getAllNews(): NewsItem[] {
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

export function getNewsBySlug(slug: string): NewsItem | null {
  return getAllNews().find((item) => item.slug === slug) || null;
}

export function getNewsByCategory(category: Category): NewsItem[] {
  return getAllNews().filter((item) => item.category === category);
}

export function getRelatedNews(item: NewsItem, limit: number = 4): NewsItem[] {
  return getAllNews()
    .filter((n) => n.id !== item.id)
    .filter((n) => n.category === item.category || n.tags.some((t) => item.tags.includes(t)))
    .slice(0, limit);
}

export function getLatestNews(limit: number = 20): NewsItem[] {
  return getAllNews().slice(0, limit);
}

export function getAllTags(): { tag: string; count: number }[] {
  const tagMap = new Map<string, number>();
  for (const item of getAllNews()) {
    for (const tag of item.tags) {
      tagMap.set(tag, (tagMap.get(tag) || 0) + 1);
    }
  }
  return Array.from(tagMap.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
}

export function searchNews(query: string): NewsItem[] {
  const q = query.toLowerCase();
  return getAllNews().filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q))
  );
}

export function getAllSlugs(): string[] {
  return getAllNews().map((item) => item.slug);
}
