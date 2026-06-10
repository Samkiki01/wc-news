'use client';

import { useCallback } from 'react';

interface Props {
  title: string;
  url: string;
  summary?: string;
}

export default function SocialShare({ title, url, summary }: Props) {
  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url);
      alert('链接已复制！');
    } catch {
      // fallback
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      alert('链接已复制！');
    }
  }, [url]);

  const encodedTitle = encodeURIComponent(title);
  const encodedUrl = encodeURIComponent(url);

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-400 mr-1">分享：</span>
      {/* Twitter/X */}
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="px-2.5 py-1.5 text-xs bg-black text-white rounded-lg hover:bg-gray-800 transition-colors"
        title="分享到 Twitter/X"
      >
        𝕏
      </a>
      {/* Facebook */}
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="px-2.5 py-1.5 text-xs bg-[#1877F2] text-white rounded-lg hover:bg-[#166fe5] transition-colors"
        title="分享到 Facebook"
      >
        f
      </a>
      {/* WeChat — copy link for now */}
      <button
        onClick={copyLink}
        className="px-2.5 py-1.5 text-xs bg-[#07C160] text-white rounded-lg hover:bg-[#06ad56] transition-colors"
        title="复制链接"
      >
        复制链接
      </button>
    </div>
  );
}
