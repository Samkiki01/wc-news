import { getLatestNews } from '@/lib/news';
import NewsList from '@/components/NewsList';
import Sidebar from '@/components/Sidebar';
import { getTheme } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const allNews = await getLatestNews(40);
  const t = getTheme();

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className={`text-lg font-semibold ${t.accent}`}>最新新闻</h1>
        <span className="text-[10px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">实时</span>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-1 min-w-0">
          <NewsList items={allNews} />
        </div>
        <div className="w-full lg:w-56 shrink-0">
          <Sidebar />
        </div>
      </div>
    </div>
  );
}
