import Link from 'next/link';
import { SITE_NAME, CATEGORY_LIST, getTheme } from '@/lib/constants';

export default function Header() {
  const t = getTheme();

  return (
    <header className={`${t.header} text-white sticky top-0 z-50`}>
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex items-center justify-between h-12 md:h-14">
          <Link href="/" className="font-semibold text-base md:text-lg tracking-tight">
            {SITE_NAME}
          </Link>
          <nav className="hidden md:flex items-center gap-0.5 text-xs">
            {CATEGORY_LIST.map(cat => (
              <Link key={cat.slug} href={`/category/${cat.slug}`} className="px-2.5 py-1.5 rounded hover:bg-white/10 transition-colors">
                {cat.name}
              </Link>
            ))}
            <Link href="/search" className="px-2.5 py-1.5 rounded hover:bg-white/10 transition-colors ml-1">搜索</Link>
          </nav>
          <div className="flex md:hidden items-center gap-1 text-xs">
            <Link href="/category/match" className="px-2 py-1 rounded hover:bg-white/10">赛程</Link>
            <Link href="/category/player" className="px-2 py-1 rounded hover:bg-white/10">球星</Link>
            <Link href="/search" className="px-2 py-1 rounded hover:bg-white/10">搜索</Link>
          </div>
        </div>
      </div>
    </header>
  );
}
