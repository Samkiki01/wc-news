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

// Rotating themes — changes based on week number
const THEMES = [
  { bg: 'bg-stone-50', header: 'bg-stone-800', accent: 'text-stone-700', link: 'text-stone-600', border: 'border-stone-200', tag: 'bg-stone-100 text-stone-600', btn: 'bg-stone-800 text-white hover:bg-stone-700' },
  { bg: 'bg-gray-50', header: 'bg-gray-900', accent: 'text-gray-700', link: 'text-gray-600', border: 'border-gray-200', tag: 'bg-gray-100 text-gray-600', btn: 'bg-gray-900 text-white hover:bg-gray-800' },
  { bg: 'bg-zinc-50', header: 'bg-zinc-800', accent: 'text-zinc-700', link: 'text-zinc-600', border: 'border-zinc-200', tag: 'bg-zinc-100 text-zinc-600', btn: 'bg-zinc-800 text-white hover:bg-zinc-700' },
  { bg: 'bg-neutral-50', header: 'bg-neutral-900', accent: 'text-neutral-700', link: 'text-neutral-600', border: 'border-neutral-200', tag: 'bg-neutral-100 text-neutral-600', btn: 'bg-neutral-900 text-white hover:bg-neutral-800' },
  { bg: 'bg-slate-50', header: 'bg-slate-800', accent: 'text-slate-700', link: 'text-slate-600', border: 'border-slate-200', tag: 'bg-slate-100 text-slate-600', btn: 'bg-slate-800 text-white hover:bg-slate-700' },
  { bg: 'bg-amber-50', header: 'bg-amber-900', accent: 'text-amber-800', link: 'text-amber-700', border: 'border-amber-200', tag: 'bg-amber-100 text-amber-700', btn: 'bg-amber-900 text-white hover:bg-amber-800' },
  { bg: 'bg-blue-50', header: 'bg-blue-900', accent: 'text-blue-800', link: 'text-blue-700', border: 'border-blue-200', tag: 'bg-blue-100 text-blue-700', btn: 'bg-blue-900 text-white hover:bg-blue-800' },
];

export function getTheme() {
  const week = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
  return THEMES[week % THEMES.length];
}
