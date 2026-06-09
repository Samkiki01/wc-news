import { getLatestNews } from '@/lib/news';
import { NewsCardFeatured } from '@/components/NewsCard';
import NewsGrid from '@/components/NewsList';
import Sidebar from '@/components/Sidebar';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const allNews = await getLatestNews(30);
  const featured = allNews[0] || null;
  const gridNews = featured ? allNews.slice(1, 13) : allNews.slice(0, 12);
  const listNews = allNews.slice(featured ? 13 : 12);

  return (
    <div className="max-w-6xl mx-auto px-5 py-8">
      {/* Featured Story */}
      {featured && (
        <section className="mb-10">
          <div className="flex items-center gap-2 mb-5">
            <span className="w-1 h-4 bg-gray-900 rounded-full" />
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">头条</h2>
          </div>
          <NewsCardFeatured item={featured} />
        </section>
      )}

      {/* Main Grid + Sidebar */}
      <div className="flex flex-col lg:flex-row gap-10">
        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* News Grid */}
          {gridNews.length > 0 && (
            <section className="mb-10">
              <div className="flex items-center gap-2 mb-5">
                <span className="w-1 h-4 bg-gray-400 rounded-full" />
                <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">最新报道</h2>
              </div>
              <NewsGrid items={gridNews} />
            </section>
          )}

          {/* More News List */}
          {listNews.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3">
                <span className="w-1 h-4 bg-gray-200 rounded-full" />
                <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">更多新闻</h2>
              </div>
              <div className="divide-y divide-gray-50">
                {listNews.map(item => (
                  <article key={item.id} className="group">
                    <a href={`/news/${item.id}`} className="block py-2.5 px-1 -mx-1 rounded hover:bg-gray-50/50 transition-colors">
                      <h3 className="text-[13px] text-gray-700 leading-snug group-hover:text-gray-900 transition-colors line-clamp-1">
                        {item.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] text-gray-400">{item.sourceName}</span>
                        <span className="text-[10px] text-gray-300">
                          {new Date(item.publishedAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    </a>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-60 shrink-0">
          <Sidebar />
        </div>
      </div>
    </div>
  );
}
