import Link from 'next/link';
import type { NewsItem } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';

export default function HeroNews({ item }: { item: NewsItem }) {
  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <section className="relative rounded-xl overflow-hidden bg-gradient-to-r from-green-800 to-emerald-700 text-white mb-8">
      {/* Background image if available */}
      {item.imageUrl && (
        <img
          src={item.imageUrl}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          loading="eager"
        />
      )}
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative p-6 md:p-10 flex flex-col justify-end min-h-[320px] md:min-h-[400px]">
        <span className="text-xs px-3 py-1 bg-white/20 backdrop-blur rounded-full inline-block w-fit mb-3">
          {cat?.name || item.category} · {date}
        </span>

        <h1 className="text-2xl md:text-4xl font-bold mb-3 leading-tight max-w-2xl">
          <Link href={`/news/${item.slug}`} className="hover:underline">
            {item.title}
          </Link>
        </h1>

        <p className="text-base md:text-lg text-white/80 mb-4 max-w-xl line-clamp-3">
          {item.summary}
        </p>

        <div className="flex items-center gap-3">
          <Link
            href={`/news/${item.slug}`}
            className="px-5 py-2 bg-white text-green-800 rounded-full font-semibold text-sm hover:bg-gray-100 transition-colors"
          >
            阅读全文 →
          </Link>
          <span className="text-sm text-white/60">来源: {item.sourceName}</span>
        </div>
      </div>
    </section>
  );
}
