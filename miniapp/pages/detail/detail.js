const api = require('../../utils/api');

Page({
  data: { article: null, loading: true },

  onLoad(options) {
    if (options.id) {
      wx.setNavigationBarTitle({ title: '新闻详情' });
      api.getNewsDetail(options.id).then(article => {
        // Strip HTML tags for mini program display
        article.content = article.content.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, '');
        this.setData({ article });
      }).catch(() => {
        wx.showToast({ title: '加载失败', icon: 'none' });
      }).finally(() => this.setData({ loading: false }));
    }
  },
});
