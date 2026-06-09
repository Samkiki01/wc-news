import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { Category } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { getNewsByCategory } from '@/lib/news';
import NewsList from '@/components/NewsList';
import Sidebar from '@/components/Sidebar';

export const revalidate = 3600;

export function generateStaticParams() {
  return Object.keys(CATEGORIES).map(key => ({ category: key }));
}

interface Props { params: Promise<{ category: string }>; }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const cat = CATEGORIES[category as Category];
  if (!cat) return { title: '分类未找到' };
  return { title: `${cat.name} | 世界杯新闻`, description: `${cat.name}相关世界杯新闻` };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const cat = CATEGORIES[category as Category];
  if (!cat) notFound();

  const items = await getNewsByCategory(category as Category);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-lg font-semibold text-gray-900 mb-1">{cat.name} <span className="text-sm font-normal text-gray-400 ml-1">({items.length})</span></h1>
      <div className="flex flex-col lg:flex-row gap-8 mt-6">
        <div className="flex-1"><NewsList items={items} emptyMessage={`暂无${cat.name}相关新闻`} /></div>
        <div className="w-full lg:w-56 shrink-0"><Sidebar /></div>
      </div>
    </div>
  );
}
