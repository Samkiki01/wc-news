import type { NewsItem } from '@/lib/types';
import { getRelatedNews } from '@/lib/news';
import { NewsCardSmall } from './NewsCard';

export default async function RelatedNews({ current }: { current: NewsItem }) {
  const related = await getRelatedNews(current, 4);
  if (related.length === 0) return null;

  return (
    <section className="mt-10 pt-8 border-t border-gray-100">
      <div className="flex items-center gap-2 mb-4">
        <span className="w-1 h-3 bg-gray-300 rounded-full" />
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">相关</h2>
      </div>
      <div className="divide-y divide-gray-50">
        {related.map(item => <NewsCardSmall key={item.id} item={item} />)}
      </div>
    </section>
  );
}
