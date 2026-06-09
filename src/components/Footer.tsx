export default function Footer() {
  return (
    <footer className="bg-[#0a2f1a] text-green-200/60 mt-16">
      <div className="max-w-6xl mx-auto px-5 py-6 flex items-center justify-between text-xs">
        <span>⚽ 世界杯新闻 &copy; {new Date().getFullYear()}</span>
        <span>Google News 自动聚合 · 全中文</span>
      </div>
    </footer>
  );
}
