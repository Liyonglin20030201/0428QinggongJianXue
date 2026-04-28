const app = getApp();

Page({
  data: {
    jobId: '',
    job: null,
    loading: true,
    hasApplied: false,
    applying: false
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ jobId: options.id });
      this.loadJobDetail();
      this.checkApplication();
    }
  },

  async loadJobDetail() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'job',
        data: {
          action: 'getJobDetail',
          jobId: this.data.jobId
        }
      });

      if (result.result.success) {
        this.setData({
          job: result.result.data
        });
      }
    } catch (err) {
      console.error('获取岗位详情失败:', err);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  async checkApplication() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'checkApplication',
          jobId: this.data.jobId
        }
      });

      if (result.result.success) {
        this.setData({
          hasApplied: result.result.data.hasApplied
        });
      }
    } catch (err) {
      console.error('检查申请状态失败:', err);
    }
  },

  async applyJob() {
    const userInfo = wx.getStorageSync('userInfo');
    
    if (!userInfo || !userInfo.studentId) {
      wx.showModal({
        title: '提示',
        content: '请先绑定学号后再申请岗位',
        showCancel: false,
        success: () => {
          wx.navigateTo({
            url: '/pages/student/bind-student/bind-student'
          });
        }
      });
      return;
    }

    this.setData({ applying: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'applyJob',
          jobId: this.data.jobId
        }
      });

      const res = result.result;
      if (res.success) {
        wx.showToast({
          title: '申请成功',
          icon: 'success'
        });
        this.setData({ hasApplied: true });
      } else {
        wx.showToast({
          title: res.message || '申请失败',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('申请岗位失败:', err);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      this.setData({ applying: false });
    }
  }
});
