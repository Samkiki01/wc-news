import { getLatestNews } from '@/lib/news';
import { NewsCardFeatured } from '@/components/NewsCard';
import NewsGrid from '@/components/NewsList';
import Sidebar from '@/components/Sidebar';

// ISR: 5分钟静态缓存，后台增量更新，瞬间加载
export const revalidate = 300;

export default async function HomePage() {
  const allNews = await getLatestNews(30);
  const featured = allNews[0] || null;
  const gridNews = featured ? allNews.slice(1, 13) : allNews.slice(0, 12);
  const listNews = allNews.slice(featured ? 13 : 12);

  return (
    <div>
      {/* Featured Hero */}
      {featured && (
        <section className="mb-8">
          <div className="max-w-6xl mx-auto px-5 pt-6">
            <NewsCardFeatured item={featured} />
          </div>
        </section>
      )}

      <div className="max-w-6xl mx-auto px-5 pb-12">
        <div className="flex flex-col lg:flex-row gap-10">
          {/* Main Content */}
          <div className="flex-1 min-w-0">
            {/* Grid Section */}
            {gridNews.length > 0 && (
              <section className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-1 h-4 bg-green-600 rounded-full" />
                  <h2 className="text-xs font-bold text-gray-500 uppercase tracking-widest">最新报道</h2>
                  <span className="text-[10px] text-gray-400 bg-green-50 px-2 py-0.5 rounded-full">实时更新</span>
                </div>
                <NewsGrid items={gridNews} />
              </section>
            )}

            {/* More News */}
            {listNews.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-1 h-4 bg-gray-300 rounded-full" />
                  <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">更多新闻</h2>
                </div>
                <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50 px-4">
                  {listNews.map(item => (
                    <article key={item.id} className="group">
                      <a href={`/news/${item.id}`} className="block py-3 hover:bg-green-50/20 -mx-4 px-4 rounded transition-colors">
                        <h3 className="text-[13px] text-gray-700 leading-snug group-hover:text-green-700 transition-colors line-clamp-1 font-medium">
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
            <div className="lg:sticky lg:top-20">
              <Sidebar />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
