const BASE = 'https://wc-news-mu.vercel.app/api/miniapp';

function request(url) {
  return new Promise((resolve, reject) => {
    wx.request({
      url,
      success: (res) => {
        if (res.data.success) resolve(res.data.data);
        else reject(res.data.error || '请求失败');
      },
      fail: (err) => reject(err.errMsg || '网络错误'),
    });
  });
}

module.exports = {
  getNewsList(page = 1, limit = 20) {
    return request(`${BASE}?action=list&page=${page}&limit=${limit}`);
  },

  getNewsDetail(id) {
    return request(`${BASE}?action=detail&id=${id}`);
  },

  getCategoryNews(category) {
    return request(`${BASE}?action=category&category=${category}`);
  },

  searchNews(query) {
    return request(`${BASE}?action=search&q=${encodeURIComponent(query)}`);
  },

  getCategories() {
    return request(`${BASE}?action=categories`);
  },
};
