import Link from 'next/link';
import { getAllTags } from '@/lib/news';
import { CATEGORY_LIST } from '@/lib/constants';

export default async function Sidebar() {
  const tags = (await getAllTags()).slice(0, 20);

  return (
    <aside className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="font-bold text-gray-900 mb-3">📂 新闻分类</h3>
        <nav className="space-y-1">
          {CATEGORY_LIST.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="block px-3 py-2 rounded-md text-sm text-gray-600 hover:bg-green-50 hover:text-green-700 transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </nav>
      </div>

      {tags.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-bold text-gray-900 mb-3">🏷️ 热门标签</h3>
          <div className="flex flex-wrap gap-2">
            {tags.map(({ tag, count }) => (
              <Link
                key={tag}
                href={`/search?q=${encodeURIComponent(tag)}`}
                className="px-2.5 py-1 bg-gray-100 hover:bg-green-100 text-gray-600 hover:text-green-700 rounded-full text-xs transition-colors"
              >
                #{tag} <span className="text-gray-400">({count})</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="font-bold text-gray-900 mb-2">📰 关于本站</h3>
        <p className="text-sm text-gray-500 leading-relaxed">
          2026 FIFA 世界杯新闻自动聚合平台。每小时从 Google News
          抓取最新世界杯新闻并翻译为中文。
        </p>
      </div>
    </aside>
  );
}
