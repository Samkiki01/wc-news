'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import type { NewsItem } from '@/lib/types';
import SearchBar from '@/components/SearchBar';
import NewsCard from '@/components/NewsCard';

function Results() {
  const sp = useSearchParams();
  const query = sp.get('q') || '';
  const [results, setResults] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query.trim();
    if (!q) { setResults([]); setLoading(false); return; }
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(q)}`)
      .then(r => r.json()).then(d => setResults(d.results || [])).catch(() => setResults([]))
      .finally(() => setLoading(false));
  }, [query]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-lg font-semibold text-gray-900 mb-4">搜索</h1>
      <SearchBar initialQuery={query} />
      <div className="mt-6">
        {loading ? <div className="text-center py-12 text-gray-300 text-sm">搜索中...</div>
        : query && results.length === 0 ? <div className="text-center py-12 text-gray-300 text-sm">未找到结果</div>
        : results.length > 0 ? <div>
          <p className="text-xs text-gray-400 mb-4">{results.length} 条结果</p>
          <div className="divide-y divide-gray-50">{results.map(item => <NewsCard key={item.id} item={item} />)}</div>
        </div> : null}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return <Suspense fallback={<div className="max-w-3xl mx-auto px-4 py-6"><div className="text-center py-12 text-gray-300 text-sm">加载中...</div></div>}><Results /></Suspense>;
}
