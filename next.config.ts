import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable stale-while-revalidate for dynamic pages
  // Pages serve cached version while revalidating in background
  experimental: {
    staleTimes: {
      dynamic: 30,     // 30s stale cache for dynamic pages
      static: 300,     // 5min stale cache for static pages
    },
  },
  // Cache-Control headers for different page types
  async headers() {
    return [
      // News detail pages: short cache, frequent revalidation
      {
        source: '/news/:slug',
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=60, stale-while-revalidate=300' },
        ],
      },
      // Category pages: medium cache
      {
        source: '/category/:category',
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=3600, stale-while-revalidate=600' },
        ],
      },
      // SEO landing pages: long cache, good for Google indexing
      {
        source: '/seo/:slug',
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=86400, stale-while-revalidate=3600' },
        ],
      },
      // Static assets
      {
        source: '/sitemap.xml',
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=3600, stale-while-revalidate=600' },
        ],
      },
    ];
  },
};

export default nextConfig;
