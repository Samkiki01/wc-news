import { getLatestNews } from '@/lib/news';
import HeroNews from '@/components/HeroNews';
import NewsList from '@/components/NewsList';
import Sidebar from '@/components/Sidebar';

export const revalidate = 3600;

export default async function HomePage() {
  const allNews = await getLatestNews(50);
  const heroNews = allNews[0] || null;
  const listNews = heroNews ? allNews.slice(1) : allNews;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {heroNews && <HeroNews item={heroNews} />}

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold text-gray-900 mb-4">📰 最新新闻</h2>
          <NewsList items={listNews} />
        </div>

        <div className="w-full lg:w-72 shrink-0">
          <Sidebar />
        </div>
      </div>
    </div>
  );
}
