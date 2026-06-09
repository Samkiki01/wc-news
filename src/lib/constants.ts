import type { Category } from './types';

export const SITE_NAME = '世界杯新闻';
export const SITE_DESCRIPTION = '2026 FIFA世界杯中文新闻 — 实时更新';
export const SITE_URL = process.env.SITE_URL || 'https://wc-news-mu.vercel.app';

export const CATEGORIES: Record<Category, { name: string; slug: string }> = {
  match: { name: '赛程', slug: 'match' },
  team: { name: '球队', slug: 'team' },
  player: { name: '球星', slug: 'player' },
  highlight: { name: '集锦', slug: 'highlight' },
  analysis: { name: '分析', slug: 'analysis' },
  'off-field': { name: '场外', slug: 'off-field' },
};

export const CATEGORY_LIST = Object.entries(CATEGORIES).map(([key, val]) => ({ key: key as Category, ...val }));
