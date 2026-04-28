const app = getApp();

Page({
  data: {
    currentTab: 'all',
    applications: [],
    loading: true
  },

  onShow() {
    this.loadApplications();
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      currentTab: tab,
      applications: []
    });
    this.loadApplications();
  },

  async loadApplications() {
    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'getMyApplications',
          status: this.data.currentTab === 'all' ? null : this.data.currentTab
        }
      });

      if (result.result.success) {
        this.setData({
          applications: result.result.data
        });
      }
    } catch (err) {
      console.error('获取申请列表失败:', err);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  getStatusText(status) {
    const statusMap = {
      pending: '待审核',
      accepted: '已录用',
      rejected: '已拒绝'
    };
    return statusMap[status] || status;
  },

  viewJobDetail(e) {
    const jobId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/student/job-detail/job-detail?id=${jobId}`
    });
  },

  goToSignIn(e) {
    const applicationId = e.currentTarget.dataset.applicationId;
    wx.navigateTo({
      url: `/pages/student/sign-in/sign-in?applicationId=${applicationId}`
    });
  }
});
