import type { NewsItem } from '@/lib/types';
import NewsCard from './NewsCard';

interface NewsListProps {
  items: NewsItem[];
  emptyMessage?: string;
}

export default function NewsList({ items, emptyMessage = '暂无新闻' }: NewsListProps) {
  if (items.length === 0) {
    return (
      <div className="text-center py-20 text-gray-400">
        <div className="text-5xl mb-4">📭</div>
        <p className="text-lg">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {items.map((item) => (
        <NewsCard key={item.id} item={item} />
      ))}
    </div>
  );
}
