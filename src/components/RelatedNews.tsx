import type { NewsItem } from '@/lib/types';
import { getRelatedNews } from '@/lib/news';
import NewsCard from './NewsCard';

export default async function RelatedNews({ current }: { current: NewsItem }) {
  const related = await getRelatedNews(current, 3);
  if (related.length === 0) return null;

  return (
    <section className="mt-10 pt-6 border-t border-gray-100">
      <h2 className="text-sm font-medium text-gray-500 mb-4 uppercase tracking-wider">相关新闻</h2>
      <div className="divide-y divide-gray-50">
        {related.map(item => <NewsCard key={item.id} item={item} />)}
      </div>
    </section>
  );
}
