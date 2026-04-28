const app = getApp();

Page({
  data: {
    userInfo: {},
    stats: {
      pendingApplications: 0,
      activeJobs: 0,
      totalHours: 0
    },
    announcements: []
  },

  onShow() {
    this.loadUserInfo();
    this.loadStats();
    this.loadAnnouncements();
  },

  loadUserInfo() {
    const userInfo = wx.getStorageSync('userInfo');
    this.setData({ userInfo });
  },

  async loadStats() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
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

  async loadAnnouncements() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'common',
        data: {
          action: 'getAnnouncements',
          limit: 3
        }
      });

      if (result.result.success) {
        this.setData({
          announcements: result.result.data
        });
      }
    } catch (err) {
      console.error('获取公告失败:', err);
    }
  },

  navigateTo(e) {
    const url = e.currentTarget.dataset.url;
    wx.navigateTo({ url });
  },

  viewAnnouncement() {
    wx.showToast({
      title: '公告功能开发中',
      icon: 'none'
    });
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
