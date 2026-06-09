App({
  globalData: {
    apiBase: 'https://wc-news-mu.vercel.app/api/miniapp',
    categories: []
  },

  onLaunch() {
    // Fetch categories on launch
    this.fetchCategories();
  },

  fetchCategories() {
    wx.request({
      url: `${this.globalData.apiBase}?action=categories`,
      success: (res) => {
        if (res.data.success) {
          this.globalData.categories = res.data.data;
        }
      }
    });
  }
});
