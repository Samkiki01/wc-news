import Link from 'next/link';
import { SITE_NAME, CATEGORY_LIST } from '@/lib/constants';

export default function Header() {
  return (
    <header className="bg-green-700 text-white sticky top-0 z-50 shadow-lg">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-14 md:h-16">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg md:text-xl shrink-0">
            <span className="text-2xl">⚽</span>
            <span>{SITE_NAME}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm">
            {CATEGORY_LIST.map((cat) => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className="px-3 py-1.5 rounded-md hover:bg-green-600 transition-colors whitespace-nowrap"
              >
                {cat.name}
              </Link>
            ))}
            <Link
              href="/search"
              className="px-3 py-1.5 rounded-md hover:bg-green-600 transition-colors"
              title="搜索"
            >
              🔍
            </Link>
          </nav>

          <div className="flex md:hidden items-center gap-2">
            <Link href="/search" className="p-2 hover:bg-green-600 rounded-md">
              🔍
            </Link>
            <Link href="/category/match" className="text-xs px-2 py-1 bg-green-600 rounded">
              赛程
            </Link>
            <Link href="/category/player" className="text-xs px-2 py-1 bg-green-600 rounded">
              球星
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
