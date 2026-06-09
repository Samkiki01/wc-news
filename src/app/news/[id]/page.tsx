import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getNewsById } from '@/lib/news';
import { generateNewsMetadata, generateNewsJsonLd } from '@/lib/seo';
import { CATEGORIES } from '@/lib/constants';

export const dynamic = 'force-dynamic';

interface Props { params: Promise<{ id: string }>; }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const item = await getNewsById(id);
  if (!item) return { title: '新闻未找到' };
  return generateNewsMetadata(item);
}

export default async function NewsDetailPage({ params }: Props) {
  const { id } = await params;
  const item = await getNewsById(id);
  if (!item) notFound();

  const cat = CATEGORIES[item.category];
  const date = new Date(item.publishedAt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
  const jsonLd = generateNewsJsonLd(item);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <nav className="text-xs text-gray-400 mb-6 flex items-center gap-1 flex-wrap">
        <a href="/" className="hover:text-gray-600">首页</a><span>/</span>
        <a href={`/category/${item.category}`} className="hover:text-gray-600">{cat?.name}</a><span>/</span>
        <span className="text-gray-300 truncate max-w-[200px]">{item.title.slice(0, 30)}</span>
      </nav>

      <article>
        <div className="mb-8 pb-8 border-b border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs px-2.5 py-0.5 bg-gray-100 text-gray-500 rounded-full font-medium">{cat?.name}</span>
            <span className="text-xs text-gray-400">{date}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 leading-snug mb-3">{item.title}</h1>
          <p className="text-base text-gray-500 leading-relaxed">{item.summary}</p>
          <div className="flex flex-wrap gap-1.5 mt-4">
            {item.tags.map(tag => (
              <a key={tag} href={`/search?q=${encodeURIComponent(tag)}`} className="px-2 py-0.5 bg-gray-50 text-gray-400 rounded text-xs hover:bg-gray-100 transition-colors">#{tag}</a>
            ))}
          </div>
        </div>

        <div dangerouslySetInnerHTML={{ __html: item.content }} className="text-gray-700 leading-relaxed text-base" />

        <div className="mt-8 pt-4 border-t border-gray-100">
          <p className="text-xs text-gray-400">
            原文: <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-gray-500 hover:underline">{item.sourceName} →</a>
          </p>
        </div>
      </article>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  );
}
