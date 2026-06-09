const api = require('../../utils/api');

Page({
  data: { categoryName: '', items: [], loading: true },

  onLoad(options) {
    const cat = options.cat || 'match';
    wx.setNavigationBarTitle({ title: '分类' });
    api.getCategoryNews(cat).then(data => {
      this.setData({ categoryName: data.name, items: data.items });
    }).finally(() => this.setData({ loading: false }));
  },

  goDetail(e) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` });
  },
});
