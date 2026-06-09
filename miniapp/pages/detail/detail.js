var API = 'https://wc-news-mu.vercel.app/api/miniapp';

Page({
  data: { article: null, loading: true },

  onLoad() {
    var id = wx.getStorageSync('newsId') || '';
    if (!id) { this.setData({ loading: false }); return; }

    var that = this;
    wx.request({
      url: API + '?action=detail&id=' + id,
      timeout: 10000,
      success(r) {
        if (r.data && r.data.success) {
          var a = r.data.data;
          a.content = (a.content||'').replace(/<[^>]*>/g,'').replace(/&[^;]+;/g,'');
          that.setData({ article: a, loading: false });
        } else { that.setData({ loading: false }); }
      },
      fail() { that.setData({ loading: false }); wx.showToast({ title:'网络加载失败', icon:'none' }); }
    });
  }
});
