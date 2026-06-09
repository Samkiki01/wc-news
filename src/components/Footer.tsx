export default function Footer() {
  return (
    <footer className="bg-[#0a1a10] text-green-200/60 mt-16">
      <div className="max-w-6xl mx-auto px-5 py-8 flex flex-col md:flex-row items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span>⚽</span>
          <span>世界杯新闻 &copy; {new Date().getFullYear()}</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Google News 自动聚合</span>
          <span className="text-green-200/30">|</span>
          <span>每小时更新</span>
          <span className="text-green-200/30">|</span>
          <span>全中文</span>
        </div>
      </div>
    </footer>
  );
}
