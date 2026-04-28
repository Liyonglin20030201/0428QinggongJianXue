const app = getApp();

Page({
  data: {
    overview: {
      totalStudents: 0,
      totalEmployers: 0,
      totalJobs: 0,
      totalApplications: 0
    },
    jobStats: {
      active: 0,
      closed: 0,
      urgent: 0
    },
    applicationStats: {
      pending: 0,
      accepted: 0,
      rejected: 0
    },
    workHoursStats: {
      currentMonthHours: 0,
      currentMonthSalary: 0,
      totalHours: 0,
      totalSalary: 0
    },
    popularJobTypes: [],
    recentActivities: []
  },

  onShow() {
    this.loadStatistics();
  },

  async loadStatistics() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'getStatistics'
        }
      });

      if (result.result.success) {
        this.setData({
          overview: result.result.data.overview,
          jobStats: result.result.data.jobStats,
          applicationStats: result.result.data.applicationStats,
          workHoursStats: result.result.data.workHoursStats,
          popularJobTypes: result.result.data.popularJobTypes,
          recentActivities: result.result.data.recentActivities
        });
      }
    } catch (err) {
      console.error('获取统计数据失败:', err);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    }
  },

  getActivityIcon(type) {
    const iconMap = {
      'new-job': '💼',
      'new-application': '📝',
      'salary-settled': '💰',
      'new-student': '👨‍🎓',
      'new-employer': '🏢'
    };
    return iconMap[type] || '📋';
  }
});
