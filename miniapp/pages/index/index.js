var API = 'https://wc-news-mu.vercel.app/api/miniapp';
var DEMO = [
  { id:'demo-1', title:'2026世界杯揭幕战即将打响！墨西哥城准备就绪', category:'赛程', sourceName:'新浪体育', publishedAt:'2026-06-09', summary:'2026年FIFA世界杯将于6月11日在墨西哥城阿兹特克体育场拉开帷幕。' },
  { id:'demo-2', title:'梅西确认参加第六届世界杯，阿根廷抵达美国', category:'球星', sourceName:'腾讯新闻', publishedAt:'2026-06-09', summary:'38岁的梅西将迎来个人第六届世界杯，阿根廷队已抵达美国备战。' },
  { id:'demo-3', title:'C罗发文：第六次世界杯之旅，感谢所有人', category:'球星', sourceName:'网易体育', publishedAt:'2026-06-09', summary:'41岁的C罗正式开启个人第六次世界杯征程。' },
  { id:'demo-4', title:'中国裁判马宁：全力以赴展现中国足球风采', category:'场外', sourceName:'新华社', publishedAt:'2026-06-09', summary:'中国裁判组马宁、傅明、周飞已抵达美国。' },
  { id:'demo-5', title:'世界杯48队赛制全解析：小组出线规则变化', category:'分析', sourceName:'懂球帝', publishedAt:'2026-06-08', summary:'2026世界杯首次扩军至48支球队，小组赛规则有重大变化。' },
  { id:'demo-6', title:'巴西队热身赛4-0大胜，内马尔状态火热', category:'球队', sourceName:'虎扑体育', publishedAt:'2026-06-08', summary:'巴西队在最后一场热身赛中以4-0大胜，展现出强劲实力。' },
  { id:'demo-7', title:'姆巴佩抵达美国：我们要把奖杯带回家', category:'球星', sourceName:'体坛周报', publishedAt:'2026-06-08', summary:'法国队球星姆巴佩表示对本次世界杯充满信心。' },
  { id:'demo-8', title:'世界杯开幕式彩排曝光：阿兹特克将上演视觉盛宴', category:'集锦', sourceName:'CCTV体育', publishedAt:'2026-06-08', summary:'开幕式总导演透露将融入三国文化元素。' },
];

Page({
  data: { newsList: DEMO, loading: false, isOnline: false, page: 1 },

  onLoad() {
    var that = this;
    wx.request({
      url: API + '?action=list&page=1&limit=30',
      timeout: 10000,
      success(r) { if (r.data && r.data.success) that.setData({ newsList: r.data.data.items, isOnline: true }); },
      fail() { that.setData({ isOnline: false }); }
    });
  },

  onPullDownRefresh() {
    var that = this;
    wx.request({
      url: API + '?action=list&page=1&limit=30', timeout: 10000,
      success(r) { if (r.data && r.data.success) that.setData({ newsList: r.data.data.items, isOnline: true }); },
      complete() { wx.stopPullDownRefresh(); }
    });
  },

  goDetail(e) {
    var id = e.currentTarget.dataset.id;
    wx.setStorageSync('newsId', id);
    wx.navigateTo({ url: '/pages/detail/detail' });
  },

  goSearch() { wx.navigateTo({ url: '/pages/search/search' }); }
});
