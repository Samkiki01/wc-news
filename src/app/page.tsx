import { getLatestNews } from '@/lib/news';
import HeroNews from '@/components/HeroNews';
import NewsList from '@/components/NewsList';
import Sidebar from '@/components/Sidebar';

// Real-time: always fetch fresh Chinese RSS on every request
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const allNews = await getLatestNews(50);
  const heroNews = allNews[0] || null;
  const listNews = heroNews ? allNews.slice(1) : allNews;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {heroNews && <HeroNews item={heroNews} />}

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">📰 最新新闻</h2>
            <span className="text-xs text-gray-400 bg-green-50 px-2 py-1 rounded-full">
              实时更新中
            </span>
          </div>
          <NewsList items={listNews} />
        </div>

        <div className="w-full lg:w-72 shrink-0">
          <Sidebar />
        </div>
      </div>
    </div>
  );
}
