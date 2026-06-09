import Link from 'next/link';
import type { NewsItem } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';

// Category-based placeholder colors
const categoryGradients: Record<string, string> = {
  match: 'from-red-600 to-orange-700',
  team: 'from-blue-600 to-indigo-700',
  player: 'from-purple-600 to-pink-700',
  highlight: 'from-yellow-500 to-amber-600',
  analysis: 'from-teal-600 to-cyan-700',
  'off-field': 'from-gray-600 to-slate-700',
};
const categoryIcons: Record<string, string> = {
  match: '🏟️',
  team: '👥',
  player: '⭐',
  highlight: '🔥',
  analysis: '📊',
  'off-field': '📢',
};

export default function NewsCard({ item }: { item: NewsItem }) {
  const cat = CATEGORIES[item.category];
  const gradient = categoryGradients[item.category] || 'from-green-600 to-green-800';
  const icon = categoryIcons[item.category] || '⚽';
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <article className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow bg-white group">
      <Link href={`/news/${item.slug}`} className="block">
        <div className="flex flex-col sm:flex-row">
          {/* Image */}
          <div className={`sm:w-48 sm:shrink-0 h-40 sm:h-auto sm:min-h-[140px] bg-gradient-to-br ${gradient} flex items-center justify-center text-white text-4xl relative overflow-hidden`}>
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.title}
                className="w-full h-full object-cover absolute inset-0 group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
            ) : (
              <span>{icon}</span>
            )}
          </div>

          {/* Content */}
          <div className="p-4 flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full font-medium">
                {cat?.name || item.category}
              </span>
              <span className="text-xs text-gray-400">{date}</span>
            </div>

            <h3 className="font-bold text-lg mb-1 leading-snug line-clamp-2 text-gray-900 group-hover:text-green-700 transition-colors">
              {item.title}
            </h3>

            <p className="text-sm text-gray-500 line-clamp-2 mb-2">
              {item.summary}
            </p>

            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span>来源: {item.sourceName}</span>
              {item.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-500">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
