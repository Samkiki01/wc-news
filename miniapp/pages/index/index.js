const api = require('../../utils/api');

Page({
  data: {
    newsList: [],
    categories: [],
    categoriesObj: {},
    activeCat: '',
    page: 1,
    loading: true,
    loadingMore: false,
    hasMore: true,
  },

  onLoad() {
    this.loadCategories();
    this.loadNews();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, newsList: [], hasMore: true });
    this.loadNews().then(() => wx.stopPullDownRefresh());
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loadingMore) this.loadMore();
  },

  loadCategories() {
    api.getCategories().then(cats => {
      const obj = {};
      cats.forEach(c => obj[c.key] = c.name);
      this.setData({ categories: cats, categoriesObj: obj });
    }).catch(() => {});
  },

  loadNews() {
    this.setData({ loading: true });
    return api.getNewsList(1, 20).then(data => {
      this.setData({ newsList: data.items, hasMore: data.hasMore, page: 1 });
    }).catch(() => {
      wx.showToast({ title: '加载失败', icon: 'none' });
    }).finally(() => {
      this.setData({ loading: false });
    });
  },

  loadMore() {
    const page = this.data.page + 1;
    this.setData({ loadingMore: true });
    api.getNewsList(page, 20).then(data => {
      this.setData({
        newsList: [...this.data.newsList, ...data.items],
        hasMore: data.hasMore,
        page,
      });
    }).finally(() => this.setData({ loadingMore: false }));
  },

  filterAll() { this.setData({ activeCat: '' }); this.loadNews(); },

  filterCat(e) {
    const cat = e.currentTarget.dataset.cat;
    this.setData({ activeCat: cat, loading: true });
    api.getCategoryNews(cat).then(data => {
      this.setData({ newsList: data.items, hasMore: false });
    }).finally(() => this.setData({ loading: false }));
  },

  goDetail(e) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` });
  },

  goSearch() {
    wx.navigateTo({ url: '/pages/search/search' });
  },

  goHome() {},
});
