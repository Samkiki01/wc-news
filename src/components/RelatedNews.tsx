import type { NewsItem } from '@/lib/types';
import { getRelatedNews } from '@/lib/news';
import NewsCard from './NewsCard';

export default async function RelatedNews({ current }: { current: NewsItem }) {
  const related = await getRelatedNews(current, 3);

  if (related.length === 0) return null;

  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold text-gray-900 mb-4">📰 相关新闻</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {related.map((item) => (
          <NewsCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
