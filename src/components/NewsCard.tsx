import Link from 'next/link';
import type { NewsItem } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';

export default function NewsCard({ item }: { item: NewsItem }) {
  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });

  return (
    <article className="border-b border-gray-100 py-4 hover:bg-gray-50/50 transition-colors -mx-2 px-2 rounded">
      <Link href={`/news/${item.id}`} className="block">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">{cat?.name}</span>
              <span className="text-[10px] text-gray-300">{date}</span>
            </div>
            <h3 className="text-sm font-medium text-gray-900 leading-snug line-clamp-2 hover:text-gray-600 transition-colors">
              {item.title}
            </h3>
            <p className="text-xs text-gray-400 line-clamp-1 mt-1">{item.summary}</p>
            <div className="flex items-center gap-1.5 mt-1.5">
              <span className="text-[10px] text-gray-300">{item.sourceName}</span>
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
