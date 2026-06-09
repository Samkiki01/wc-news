import Link from 'next/link';
import { getAllTags } from '@/lib/news';

export default async function Sidebar() {
  const tags = (await getAllTags()).slice(0, 18);

  return (
    <aside className="space-y-6">
      {tags.length > 0 && (
        <div>
          <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="w-1 h-3 bg-amber-400 rounded-full" />
            热门话题
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {tags.map(({ tag, count }) => (
              <Link
                key={tag}
                href={`/search?q=${encodeURIComponent(tag)}`}
                className="px-2.5 py-1 text-[12px] text-gray-600 bg-white border border-gray-200 rounded-full hover:border-amber-400 hover:text-amber-700 hover:bg-amber-50 transition-all"
              >
                {tag}
                <span className="text-gray-300 ml-1 text-[10px]">{count}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="text-xs text-gray-400 leading-relaxed pt-4 border-t border-gray-100">
        2026 FIFA 世界杯<br />中文新闻聚合平台<br />每小时自动更新
      </div>
    </aside>
  );
}
