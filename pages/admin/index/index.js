const app = getApp();

Page({
  data: {
    userInfo: {},
    stats: {
      totalStudents: 0,
      totalEmployers: 0,
      activeJobs: 0,
      pendingAudits: 0
    },
    pendingAudits: []
  },

  onShow() {
    this.loadUserInfo();
    this.loadStats();
    this.loadPendingAudits();
  },

  loadUserInfo() {
    const userInfo = wx.getStorageSync('userInfo');
    this.setData({ userInfo });
  },

  async loadStats() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'getDashboardStats'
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

  async loadPendingAudits() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'getPendingAudits',
          limit: 5
        }
      });

      if (result.result.success) {
        this.setData({
          pendingAudits: result.result.data
        });
      }
    } catch (err) {
      console.error('获取待审核账户失败:', err);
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
