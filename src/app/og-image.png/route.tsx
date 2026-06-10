import { ImageResponse } from 'next/og';
import { SITE_NAME } from '@/lib/constants';

export const runtime = 'edge';
export const contentType = 'image/png';
export const size = { width: 1200, height: 630 };

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0a2a14 0%, #14522b 50%, #0a2a14 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
          padding: 60,
        }}
      >
        <div style={{ fontSize: 80, marginBottom: 20 }}>⚽</div>
        <div style={{ fontSize: 60, fontWeight: 900, textAlign: 'center', marginBottom: 16 }}>
          {SITE_NAME}
        </div>
        <div style={{ fontSize: 28, opacity: 0.85, textAlign: 'center' }}>
          2026 FIFA World Cup 中文新闻 · 实时更新
        </div>
        <div style={{
          position: 'absolute',
          bottom: 30,
          right: 30,
          fontSize: 18,
          opacity: 0.5,
          background: 'rgba(255,255,255,0.15)',
          padding: '6px 16px',
          borderRadius: 20,
        }}>
          wc-news-mu.vercel.app
        </div>
      </div>
    ),
    { ...size }
  );
}
