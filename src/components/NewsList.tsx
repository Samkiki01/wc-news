import type { NewsItem } from '@/lib/types';
import NewsCard from './NewsCard';

export default function NewsList({ items, emptyMessage = '暂无新闻' }: { items: NewsItem[]; emptyMessage?: string }) {
  if (items.length === 0) {
    return <div className="text-center py-16 text-gray-300 text-sm">{emptyMessage}</div>;
  }
  return (
    <div className="divide-y divide-gray-50">
      {items.map(item => <NewsCard key={item.id} item={item} />)}
    </div>
  );
}
