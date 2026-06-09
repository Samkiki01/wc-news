import Link from 'next/link';
import type { NewsItem } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';

const catColors: Record<string, string> = {
  match: 'bg-emerald-100 text-emerald-700',
  team: 'bg-blue-100 text-blue-700',
  player: 'bg-amber-100 text-amber-700',
  highlight: 'bg-red-100 text-red-700',
  analysis: 'bg-purple-100 text-purple-700',
  'off-field': 'bg-gray-100 text-gray-600',
};

/* Compact list card */
export function NewsCardSmall({ item }: { item: NewsItem }) {
  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });

  return (
    <article className="group border-b border-green-50 last:border-0">
      <Link href={`/news/${item.id}`} className="block py-3 px-1 -mx-1 rounded hover:bg-green-50/30 transition-colors">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-[13px] font-medium text-gray-800 leading-snug group-hover:text-green-800 transition-colors line-clamp-2">
              {item.title}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[11px] text-gray-400">{item.sourceName}</span>
              <span className="text-[11px] text-gray-300">{date}</span>
              {cat && <span className={`text-[10px] px-1.5 py-0.5 rounded-full hidden sm:inline ${catColors[item.category] || 'bg-gray-100 text-gray-500'}`}>{cat.name}</span>}
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}

/* Featured hero card */
export function NewsCardFeatured({ item }: { item: NewsItem }) {
  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <article className="group relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#0d3b1e] via-[#14522b] to-[#0a2a14] text-white">
      <div className="absolute inset-0 pitch-texture pointer-events-none" />
      <div className="relative p-8 md:p-10">
        <div className="flex items-center gap-3 mb-4">
          <span className="gold-shimmer text-[11px] font-bold text-black px-3 py-1 rounded-full uppercase tracking-wider">头条</span>
          <span className="text-xs text-green-300">{cat?.name}</span>
          <span className="text-xs text-green-400">{date}</span>
        </div>

        <Link href={`/news/${item.id}`}>
          <h2 className="text-2xl md:text-3xl font-bold leading-tight mb-3 hover:text-green-200 transition-colors">
            {item.title}
          </h2>
        </Link>

        <p className="text-green-200/80 text-sm leading-relaxed max-w-2xl line-clamp-3 mb-4">
          {item.summary}
        </p>

        <div className="flex items-center gap-3">
          <span className="text-xs text-green-400">{item.sourceName}</span>
          <Link href={`/news/${item.id}`} className="text-sm font-medium text-white/80 hover:text-white transition-colors flex items-center gap-1">
            阅读全文 <span className="text-green-400">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

/* Grid card */
export function NewsCardGrid({ item }: { item: NewsItem }) {
  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });

  return (
    <article className="group bg-white rounded-xl p-5 border border-green-100/50 hover:border-green-200 hover:shadow-md transition-all">
      <Link href={`/news/${item.id}`} className="block">
        <div className="flex items-center gap-2 mb-2.5">
          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${catColors[item.category] || 'bg-gray-100 text-gray-500'}`}>{cat?.name}</span>
          <span className="text-[10px] text-gray-400">{date}</span>
        </div>
        <h3 className="text-[15px] font-semibold text-gray-800 leading-snug group-hover:text-green-700 transition-colors line-clamp-3 mb-2">
          {item.title}
        </h3>
        <p className="text-xs text-gray-400 leading-relaxed line-clamp-2 mb-3">{item.summary}</p>
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-gray-400">{item.sourceName}</span>
          <span className="text-[11px] text-green-600 opacity-0 group-hover:opacity-100 transition-opacity">阅读 →</span>
        </div>
      </Link>
    </article>
  );
}

export default function NewsCard({ item }: { item: NewsItem }) {
  return <NewsCardSmall item={item} />;
}
