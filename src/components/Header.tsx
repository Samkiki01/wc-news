import Link from 'next/link';
import { SITE_NAME, CATEGORY_LIST } from '@/lib/constants';

export default function Header() {
  return (
    <header className="bg-gradient-to-r from-[#0a2a14] via-[#0d3b1e] to-[#0a2a14] text-white sticky top-0 z-50 shadow-lg">
      <div className="absolute inset-0 pitch-texture pointer-events-none" />
      <div className="max-w-6xl mx-auto px-5 relative">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight hover:opacity-90 transition-opacity">
            <span className="text-xl">⚽</span>
            <span>{SITE_NAME}</span>
            <span className="gold-shimmer text-[10px] font-bold text-black px-1.5 py-0.5 rounded ml-1">2026</span>
          </Link>

          {/* Nav */}
          <nav className="hidden md:flex items-center gap-0.5">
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

          {/* Actions */}
          <div className="flex items-center gap-3">
            <Link href="/search" className="text-sm text-green-200 hover:text-white transition-colors">搜索</Link>
            <Link href="/admin" className="text-sm text-green-300 hover:text-white transition-colors hidden md:block">管理</Link>
          </div>
        </div>
      </div>
    </header>
  );
}
