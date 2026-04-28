const app = getApp();

Page({
  data: {
    activeJob: null,
    isSignedIn: false,
    todaySignIn: null,
    historyRecords: [],
    loading: true,
    signing: false
  },

  onLoad(options) {
    if (options.applicationId) {
      this.setData({ applicationId: options.applicationId });
    }
  },

  onShow() {
    this.loadActiveJob();
    this.loadHistoryRecords();
  },

  async loadActiveJob() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'getActiveJob'
        }
      });

      if (result.result.success) {
        this.setData({
          activeJob: result.result.data,
          isSignedIn: result.result.isSignedIn,
          todaySignIn: result.result.todaySignIn
        });
      }
    } catch (err) {
      console.error('获取进行中工作失败:', err);
    }
  },

  async loadHistoryRecords() {
    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'getSignInHistory'
        }
      });

      if (result.result.success) {
        this.setData({
          historyRecords: result.result.data
        });
      }
    } catch (err) {
      console.error('获取签到历史失败:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  async handleSignIn() {
    if (!this.data.activeJob) {
      wx.showToast({
        title: '暂无进行中的工作',
        icon: 'none'
      });
      return;
    }

    this.setData({ signing: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'signIn',
          applicationId: this.data.activeJob.applicationId
        }
      });

      if (result.result.success) {
        wx.showToast({
          title: '签到成功',
          icon: 'success'
        });
        this.loadActiveJob();
      } else {
        wx.showToast({
          title: result.result.message || '签到失败',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('签到失败:', err);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      this.setData({ signing: false });
    }
  },

  async handleSignOut() {
    if (!this.data.todaySignIn) {
      return;
    }

    this.setData({ signing: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'signOut',
          signInId: this.data.todaySignIn._id
        }
      });

      if (result.result.success) {
        wx.showToast({
          title: '签退成功',
          icon: 'success'
        });
        this.loadActiveJob();
        this.loadHistoryRecords();
      } else {
        wx.showToast({
          title: result.result.message || '签退失败',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('签退失败:', err);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      this.setData({ signing: false });
    }
  },

  getStatusText(status) {
    const statusMap = {
      pending: '待确认',
      confirmed: '已确认'
    };
    return statusMap[status] || status;
  }
});
