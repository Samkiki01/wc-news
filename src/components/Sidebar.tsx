import Link from 'next/link';
import { getAllTags } from '@/lib/news';
import { CATEGORY_LIST } from '@/lib/constants';

export default async function Sidebar() {
  const tags = (await getAllTags()).slice(0, 15);

  return (
    <aside className="space-y-5 text-sm">
      <div>
        <h3 className="font-medium text-gray-900 mb-2 text-xs uppercase tracking-wider">分类</h3>
        <nav className="space-y-0.5">
          {CATEGORY_LIST.map(cat => (
            <Link key={cat.slug} href={`/category/${cat.slug}`} className="block px-2 py-1 -mx-2 rounded text-gray-500 hover:bg-gray-50 hover:text-gray-900 transition-colors text-xs">
              {cat.name}
            </Link>
          ))}
        </nav>
      </div>
      {tags.length > 0 && (
        <div>
          <h3 className="font-medium text-gray-900 mb-2 text-xs uppercase tracking-wider">标签</h3>
          <div className="flex flex-wrap gap-1">
            {tags.map(({ tag, count }) => (
              <Link key={tag} href={`/search?q=${encodeURIComponent(tag)}`} className="px-2 py-0.5 bg-gray-50 text-gray-500 hover:bg-gray-100 hover:text-gray-700 rounded text-[11px] transition-colors">
                {tag} <span className="text-gray-300">({count})</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
