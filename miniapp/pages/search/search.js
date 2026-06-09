const api = require('../../utils/api');

Page({
  data: { query: '', results: [], loading: false, searched: false },

  onInput(e) { this.setData({ query: e.detail.value }); },

  doSearch() {
    const q = this.data.query.trim();
    if (!q) return;
    this.setData({ loading: true, searched: true });
    api.searchNews(q).then(data => {
      this.setData({ results: data.items });
    }).finally(() => this.setData({ loading: false }));
  },

  goDetail(e) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` });
  },
});
