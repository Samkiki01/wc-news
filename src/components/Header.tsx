import Link from 'next/link';
import { SITE_NAME, CATEGORY_LIST } from '@/lib/constants';

export default function Header() {
  return (
    <header className="bg-gradient-to-r from-[#0a2f1a] via-[#0f3d24] to-[#0a2f1a] text-white sticky top-0 z-50 shadow-md">
      <div className="max-w-6xl mx-auto px-5">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight hover:opacity-90 transition-opacity">
            <span className="text-xl">⚽</span>
            <span>{SITE_NAME}</span>
            <span className="text-[10px] font-normal text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded">2026</span>
          </Link>

          {/* Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {CATEGORY_LIST.map(cat => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className="px-3 py-1.5 text-sm text-green-100 hover:text-white hover:bg-white/10 rounded-md transition-all"
              >
                {cat.name}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/search" className="text-sm text-green-100 hover:text-white transition-colors">搜索</Link>
          </div>
        </div>
      </div>
    </header>
  );
}
