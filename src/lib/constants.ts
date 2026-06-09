import type { Category } from './types';

export const SITE_NAME = '2026世界杯新闻';
export const SITE_DESCRIPTION = '最新最全的2026 FIFA世界杯新闻聚合 - 赛程、球队、球星、精彩瞬间';
export const SITE_URL = process.env.SITE_URL || 'https://wc-news.vercel.app';

export const CATEGORIES: Record<Category, { name: string; slug: string }> = {
  match: { name: '赛程赛果', slug: 'match' },
  team: { name: '球队动态', slug: 'team' },
  player: { name: '球星新闻', slug: 'player' },
  highlight: { name: '精彩瞬间', slug: 'highlight' },
  analysis: { name: '战术分析', slug: 'analysis' },
  'off-field': { name: '场外花絮', slug: 'off-field' },
};

export const CATEGORY_LIST = Object.entries(CATEGORIES).map(([key, val]) => ({
  key: key as Category,
  ...val,
}));

export const RSS_FEEDS = [
  {
    url: 'https://news.google.com/rss/search?q=world+cup+2026&hl=en-US&gl=US&ceid=US:en',
    language: 'en',
  },
  {
    url: 'https://news.google.com/rss/search?q=FIFA+World+Cup+2026&hl=en-US&gl=US&ceid=US:en',
    language: 'en',
  },
  {
    url: 'https://news.google.com/rss/search?q=世界杯+2026&hl=zh-CN&gl=US&ceid=US:zh-hans',
    language: 'zh',
  },
];
