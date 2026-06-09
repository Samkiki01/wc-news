var API = 'https://wc-news-mu.vercel.app/api/miniapp';

Page({
  data: { query: '', results: [], loading: false, searched: false },

  onInput(e) { this.setData({ query: e.detail.value }); },

  doSearch() {
    var q = this.data.query.trim();
    if (!q) return;
    var that = this;
    this.setData({ loading: true, searched: true });
    wx.request({
      url: API + '?action=search&q=' + encodeURIComponent(q),
      timeout: 10000,
      success(r) {
        if (r.data && r.data.success) that.setData({ results: r.data.data.items });
        else that.setData({ results: [] });
      },
      fail() { that.setData({ results: [] }); wx.showToast({ title:'搜索失败', icon:'none' }); },
      complete() { that.setData({ loading: false }); }
    });
  },

  goDetail(e) {
    var id = e.currentTarget.dataset.id;
    wx.setStorageSync('newsId', id);
    wx.navigateTo({ url: '/pages/detail/detail' });
  }
});
