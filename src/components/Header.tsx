import Link from 'next/link';
import { SITE_NAME, CATEGORY_LIST } from '@/lib/constants';

export default function Header() {
  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-5">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link href="/" className="font-bold text-lg text-gray-900 tracking-tight hover:text-gray-600 transition-colors">
            {SITE_NAME}
            <span className="ml-2 text-[10px] font-normal text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded align-middle">2026</span>
          </Link>

          {/* Center Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {CATEGORY_LIST.map(cat => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-900 hover:bg-gray-50 rounded-md transition-all"
              >
                {cat.name}
              </Link>
            ))}
          </nav>

          {/* Right */}
          <div className="flex items-center gap-3">
            <Link href="/search" className="text-sm text-gray-400 hover:text-gray-700 transition-colors">
              搜索
            </Link>
            <Link href="/admin" className="text-sm text-gray-400 hover:text-gray-700 transition-colors hidden md:block">
              管理
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
