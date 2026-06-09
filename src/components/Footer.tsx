export default function Footer() {
  return (
    <footer className="border-t border-gray-100 mt-16">
      <div className="max-w-6xl mx-auto px-5 py-8 flex items-center justify-between text-xs text-gray-400">
        <span>世界杯新闻 &copy; {new Date().getFullYear()}</span>
        <span>Google News 自动聚合 · 纯中文</span>
      </div>
    </footer>
  );
}
