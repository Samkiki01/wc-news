import Link from 'next/link';
import type { NewsItem } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';

const catColors: Record<string, string> = {
  match: 'bg-red-50 text-red-600 border-red-200',
  team: 'bg-blue-50 text-blue-600 border-blue-200',
  player: 'bg-amber-50 text-amber-700 border-amber-200',
  highlight: 'bg-purple-50 text-purple-600 border-purple-200',
  analysis: 'bg-teal-50 text-teal-600 border-teal-200',
  'off-field': 'bg-pink-50 text-pink-600 border-pink-200',
};

export function NewsCardSmall({ item }: { item: NewsItem }) {
  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });

  return (
    <article className="group border-b border-amber-100/50 last:border-0">
      <Link href={`/news/${item.id}`} className="block py-3.5 px-1 -mx-1 rounded-md hover:bg-amber-50/30 transition-colors">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-[14px] font-medium text-gray-800 leading-snug group-hover:text-[#1a5632] transition-colors line-clamp-2">
              {item.title}
            </h3>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-[11px] text-gray-400">{item.sourceName}</span>
              <span className="text-[11px] text-gray-300">{date}</span>
              {cat && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full border hidden sm:inline ${catColors[item.category] || 'bg-gray-50 text-gray-500 border-gray-200'}`}>
                  {cat.name}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function NewsCardFeatured({ item }: { item: NewsItem }) {
  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <article className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f3d24] via-[#1a5632] to-[#0a2f1a] text-white p-8 md:p-10 shadow-lg hover:shadow-xl transition-shadow">
      {/* Subtle pattern overlay */}
      <div className="absolute inset-0 opacity-5"
        style={{ backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 35px, rgba(255,255,255,.1) 35px, rgba(255,255,255,.1) 70px)' }} />
      <div className="relative">
        <Link href={`/news/${item.id}`} className="block">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-[11px] font-medium text-amber-400 uppercase tracking-wider bg-white/10 px-3 py-1 rounded-full border border-white/10">
              {cat?.name || '新闻'}
            </span>
            <span className="text-sm text-green-200">{date}</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold leading-tight group-hover:text-amber-300 transition-colors mb-4 max-w-2xl">
            {item.title}
          </h2>
          <p className="text-base text-green-100/80 leading-relaxed line-clamp-3 max-w-xl">
            {item.summary}
          </p>
          <div className="flex items-center gap-3 mt-5">
            <span className="text-sm text-green-200/70">{item.sourceName}</span>
            <span className="text-green-200/40">·</span>
            <span className="text-sm text-amber-400 group-hover:text-amber-300 transition-colors font-medium">阅读全文 →</span>
          </div>
        </Link>
      </div>
    </article>
  );
}

export function NewsCardGrid({ item }: { item: NewsItem }) {
  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });

  return (
    <article className="group bg-white rounded-xl p-5 border border-amber-100/80 hover:border-green-200 hover:shadow-md transition-all">
      <Link href={`/news/${item.id}`} className="block">
        <div className="flex items-center gap-2 mb-2.5">
          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${catColors[item.category] || 'bg-gray-50 text-gray-500 border-gray-200'}`}>
            {cat?.name}
          </span>
          <span className="text-[10px] text-gray-400">{date}</span>
        </div>
        <h3 className="text-[15px] font-semibold text-gray-800 leading-snug group-hover:text-[#1a5632] transition-colors line-clamp-3 mb-2">
          {item.title}
        </h3>
        <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{item.summary}</p>
        <div className="mt-3 text-[11px] text-gray-400 flex items-center gap-1.5">
          <span className="w-1 h-1 bg-amber-400 rounded-full" />
          {item.sourceName}
        </div>
      </Link>
    </article>
  );
}

export { NewsCardSmall as default };
