'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import type { NewsItem } from '@/lib/types';
import SearchBar from '@/components/SearchBar';
import NewsCard from '@/components/NewsCard';

function SearchResults() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';

  const [results, setResults] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(q)}`)
      .then((res) => res.json())
      .then((data) => setResults(data.results || []))
      .catch(() => setResults([]))
      .finally(() => setLoading(false));
  }, [query]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-4">🔍 搜索新闻</h1>
      <SearchBar initialQuery={query} />

      <div className="mt-6">
        {loading ? (
          <div className="text-center py-12 text-gray-400">
            <div className="animate-pulse text-4xl mb-4">⚽</div>
            <p>搜索中...</p>
          </div>
        ) : query && results.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <div className="text-5xl mb-4">🔍</div>
            <p className="text-lg">未找到与 &ldquo;{query}&rdquo; 相关的新闻</p>
            <p className="text-sm mt-2">试试其他关键词</p>
          </div>
        ) : results.length > 0 ? (
          <div>
            <p className="text-sm text-gray-400 mb-4">
              找到 {results.length} 条关于 &ldquo;{query}&rdquo; 的新闻
            </p>
            <div className="flex flex-col gap-4">
              {results.map((item) => (
                <NewsCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="max-w-4xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">🔍 搜索新闻</h1>
        <div className="text-center py-12 text-gray-400 animate-pulse">加载中...</div>
      </div>
    }>
      <SearchResults />
    </Suspense>
  );
}
