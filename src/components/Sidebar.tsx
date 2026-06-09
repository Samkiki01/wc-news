import Link from 'next/link';
import { getAllTags } from '@/lib/news';

export default async function Sidebar() {
  const tags = (await getAllTags()).slice(0, 18);

  return (
    <aside className="space-y-6">
      {tags.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="w-1 h-3 bg-green-600 rounded-full" />
            <h3 className="text-[11px] font-semibold text-gray-500 uppercase tracking-widest">热门话题</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tags.map(({ tag, count }) => (
              <Link
                key={tag}
                href={`/search?q=${encodeURIComponent(tag)}`}
                className="px-2.5 py-1 text-[12px] text-gray-600 bg-white border border-gray-200 rounded-full hover:border-green-400 hover:text-green-700 hover:bg-green-50 transition-all"
              >
                {tag}
                <span className="text-gray-300 ml-1 text-[10px]">{count}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="bg-gradient-to-br from-green-50 to-white rounded-xl p-4 border border-green-100">
        <p className="text-xs text-green-800 leading-relaxed">
          ⚽ 2026 FIFA 世界杯中文新闻聚合平台。实时抓取 Google News 中文源，每小时自动更新。
        </p>
      </div>
    </aside>
  );
}
