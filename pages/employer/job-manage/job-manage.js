const app = getApp();

Page({
  data: {
    currentTab: 'active',
    jobs: [],
    loading: true
  },

  onShow() {
    this.loadJobs();
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      currentTab: tab,
      jobs: []
    });
    this.loadJobs();
  },

  async loadJobs() {
    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'employer',
        data: {
          action: 'getMyJobs',
          status: this.data.currentTab
        }
      });

      if (result.result.success) {
        this.setData({
          jobs: result.result.data
        });
      }
    } catch (err) {
      console.error('获取岗位列表失败:', err);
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
      active: '进行中',
      closed: '已下架'
    };
    return statusMap[status] || status;
  },

  editJob(e) {
    const jobId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/employer/job-publish/job-publish?id=${jobId}`
    });
  },

  viewApplications(e) {
    const jobId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/employer/application-list/application-list?jobId=${jobId}`
    });
  },

  closeJob(e) {
    const jobId = e.currentTarget.dataset.id;
    wx.showModal({
      title: '提示',
      content: '确定要下架该岗位吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await wx.cloud.callFunction({
              name: 'employer',
              data: {
                action: 'closeJob',
                jobId: jobId
              }
            });

            if (result.result.success) {
              wx.showToast({
                title: '已下架',
                icon: 'success'
              });
              this.loadJobs();
            } else {
              wx.showToast({
                title: result.result.message || '操作失败',
                icon: 'none'
              });
            }
          } catch (err) {
            console.error('下架岗位失败:', err);
            wx.showToast({
              title: '网络错误',
              icon: 'none'
            });
          }
        }
      }
    });
  },

  republishJob(e) {
    const jobId = e.currentTarget.dataset.id;
    wx.showModal({
      title: '提示',
      content: '确定要重新发布该岗位吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await wx.cloud.callFunction({
              name: 'employer',
              data: {
                action: 'republishJob',
                jobId: jobId
              }
            });

            if (result.result.success) {
              wx.showToast({
                title: '已重新发布',
                icon: 'success'
              });
              this.loadJobs();
            } else {
              wx.showToast({
                title: result.result.message || '操作失败',
                icon: 'none'
              });
            }
          } catch (err) {
            console.error('重新发布岗位失败:', err);
            wx.showToast({
              title: '网络错误',
              icon: 'none'
            });
          }
        }
      }
    });
  }
});
