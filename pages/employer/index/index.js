const app = getApp();

Page({
  data: {
    userInfo: {},
    stats: {
      activeJobs: 0,
      pendingApplications: 0,
      totalWorkers: 0
    },
    recentApplications: []
  },

  onShow() {
    this.loadUserInfo();
    this.loadStats();
    this.loadRecentApplications();
  },

  loadUserInfo() {
    const userInfo = wx.getStorageSync('userInfo');
    this.setData({ userInfo });
  },

  async loadStats() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'employer',
        data: {
          action: 'getStats'
        }
      });

      if (result.result.success) {
        this.setData({
          stats: result.result.data
        });
      }
    } catch (err) {
      console.error('获取统计数据失败:', err);
    }
  },

  async loadRecentApplications() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'employer',
        data: {
          action: 'getRecentApplications',
          limit: 5
        }
      });

      if (result.result.success) {
        this.setData({
          recentApplications: result.result.data
        });
      }
    } catch (err) {
      console.error('获取待审核申请失败:', err);
    }
  },

  navigateTo(e) {
    const url = e.currentTarget.dataset.url;
    wx.navigateTo({ url });
  },

  logout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.logout();
        }
      }
    });
  }
});
