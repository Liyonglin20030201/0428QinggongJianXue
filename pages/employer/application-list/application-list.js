const app = getApp();

Page({
  data: {
    jobId: '',
    currentTab: 'pending',
    applications: [],
    loading: true,
    showRejectModal: false,
    rejectReason: '',
    currentApplicationId: ''
  },

  onLoad(options) {
    if (options.jobId) {
      this.setData({ jobId: options.jobId });
    }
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
        name: 'employer',
        data: {
          action: 'getApplications',
          jobId: this.data.jobId || null,
          status: this.data.currentTab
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

  handleReject(e) {
    const applicationId = e.currentTarget.dataset.id;
    this.setData({
      currentApplicationId: applicationId,
      showRejectModal: true,
      rejectReason: ''
    });
  },

  handleAccept(e) {
    const applicationId = e.currentTarget.dataset.id;
    wx.showModal({
      title: '提示',
      content: '确定要录用该学生吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await wx.cloud.callFunction({
              name: 'employer',
              data: {
                action: 'acceptApplication',
                applicationId: applicationId
              }
            });

            if (result.result.success) {
              wx.showToast({
                title: '已录用',
                icon: 'success'
              });
              this.loadApplications();
            } else {
              wx.showToast({
                title: result.result.message || '操作失败',
                icon: 'none'
              });
            }
          } catch (err) {
            console.error('录用申请失败:', err);
            wx.showToast({
              title: '网络错误',
              icon: 'none'
            });
          }
        }
      }
    });
  },

  onRejectReasonInput(e) {
    this.setData({ rejectReason: e.detail.value });
  },

  closeRejectModal() {
    this.setData({
      showRejectModal: false,
      rejectReason: '',
      currentApplicationId: ''
    });
  },

  async confirmReject() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'employer',
        data: {
          action: 'rejectApplication',
          applicationId: this.data.currentApplicationId,
          rejectReason: this.data.rejectReason
        }
      });

      if (result.result.success) {
        wx.showToast({
          title: '已拒绝',
          icon: 'success'
        });
        this.closeRejectModal();
        this.loadApplications();
      } else {
        wx.showToast({
          title: result.result.message || '操作失败',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('拒绝申请失败:', err);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    }
  },

  preventTouchMove() {
    return false;
  }
});
