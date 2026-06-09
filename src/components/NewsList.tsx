import type { NewsItem } from '@/lib/types';
import { NewsCardGrid } from './NewsCard';

export default function NewsGrid({ items, emptyMessage = '暂无新闻' }: { items: NewsItem[]; emptyMessage?: string }) {
  if (items.length === 0) {
    return <div className="text-center py-20 text-gray-300 text-sm">{emptyMessage}</div>;
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {items.map(item => <NewsCardGrid key={item.id} item={item} />)}
    </div>
  );
}
