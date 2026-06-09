import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { Category } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { getNewsByCategory } from '@/lib/news';
import NewsList from '@/components/NewsList';
import Sidebar from '@/components/Sidebar';

export const revalidate = 3600;

export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((key) => ({ category: key }));
}

interface Props {
  params: Promise<{ category: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const cat = CATEGORIES[category as Category];
  if (!cat) return { title: '分类未找到' };

  return {
    title: `${cat.name} | 世界杯新闻`,
    description: `浏览所有${cat.name}相关的最新世界杯足球新闻`,
    alternates: { canonical: `/category/${category}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const cat = CATEGORIES[category as Category];

  if (!cat) {
    notFound();
  }

  const items = await getNewsByCategory(category as Category);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        📂 {cat.name}
        <span className="text-base font-normal text-gray-400 ml-2">
          ({items.length} 篇)
        </span>
      </h1>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 min-w-0">
          <NewsList items={items} emptyMessage={`暂无${cat.name}相关新闻`} />
        </div>
        <div className="w-full lg:w-72 shrink-0">
          <Sidebar />
        </div>
      </div>
    </div>
  );
}
