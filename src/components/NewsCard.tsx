import Link from 'next/link';
import type { NewsItem } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';

export function NewsCardSmall({ item }: { item: NewsItem }) {
  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });

  return (
    <article className="group border-b border-gray-50 last:border-0">
      <Link href={`/news/${item.id}`} className="block py-3.5 px-1 -mx-1 rounded-md hover:bg-gray-50/60 transition-colors">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-[14px] font-medium text-gray-900 leading-snug group-hover:text-gray-600 transition-colors line-clamp-2">
              {item.title}
            </h3>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-[11px] text-gray-400">{item.sourceName}</span>
              <span className="text-[11px] text-gray-300">{date}</span>
              {cat && (
                <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded hidden sm:inline">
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
    <article className="group bg-gray-50/50 rounded-xl p-6 md:p-8 border border-gray-100 hover:bg-gray-50 transition-colors">
      <Link href={`/news/${item.id}`} className="block">
        <div className="flex items-center gap-3 mb-3">
          <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wider bg-white px-2 py-0.5 rounded-full border border-gray-200">
            {cat?.name || '新闻'}
          </span>
          <span className="text-xs text-gray-400">{date}</span>
        </div>
        <h2 className="text-xl md:text-2xl font-semibold text-gray-900 leading-tight group-hover:text-gray-700 transition-colors mb-3">
          {item.title}
        </h2>
        <p className="text-sm text-gray-500 leading-relaxed line-clamp-3 max-w-2xl">
          {item.summary}
        </p>
        <div className="flex items-center gap-2 mt-4">
          <span className="text-xs text-gray-400">{item.sourceName}</span>
          <span className="text-gray-200">·</span>
          <span className="text-xs text-gray-500 group-hover:text-gray-900 transition-colors">阅读全文 →</span>
        </div>
      </Link>
    </article>
  );
}

export function NewsCardGrid({ item }: { item: NewsItem }) {
  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });

  return (
    <article className="group bg-white rounded-lg p-5 border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all">
      <Link href={`/news/${item.id}`} className="block">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[10px] text-gray-500 uppercase tracking-wider">{cat?.name}</span>
          <span className="text-[10px] text-gray-300">{date}</span>
        </div>
        <h3 className="text-[15px] font-medium text-gray-900 leading-snug group-hover:text-gray-600 transition-colors line-clamp-3 mb-2">
          {item.title}
        </h3>
        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">{item.summary}</p>
        <div className="mt-3 text-[11px] text-gray-400">{item.sourceName}</div>
      </Link>
    </article>
  );
}

// Default export for backward compatibility
export default function NewsCard({ item }: { item: NewsItem }) {
  return <NewsCardSmall item={item} />;
}
