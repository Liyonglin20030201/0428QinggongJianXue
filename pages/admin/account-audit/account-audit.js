const app = getApp();

Page({
  data: {
    currentTab: 'pending',
    userTypes: ['全部类型', '学生', '用工单位'],
    userTypeIndex: null,
    auditList: [],
    loading: true,
    showRejectModal: false,
    rejectReason: '',
    currentAuditId: ''
  },

  onShow() {
    this.loadAuditList();
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      currentTab: tab,
      auditList: []
    });
    this.loadAuditList();
  },

  onUserTypeChange(e) {
    this.setData({
      userTypeIndex: e.detail.value
    });
    this.loadAuditList();
  },

  async loadAuditList() {
    this.setData({ loading: true });

    try {
      let userType = null;
      if (this.data.userTypeIndex !== null && this.data.userTypeIndex > 0) {
        userType = this.data.userTypeIndex === 1 ? 'student' : 'employer';
      }

      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'getAuditList',
          status: this.data.currentTab,
          userType: userType
        }
      });

      if (result.result.success) {
        this.setData({
          auditList: result.result.data
        });
      }
    } catch (err) {
      console.error('获取审核列表失败:', err);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  handleApprove(e) {
    const auditId = e.currentTarget.dataset.id;
    wx.showModal({
      title: '提示',
      content: '确定要通过该账户审核吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await wx.cloud.callFunction({
              name: 'admin',
              data: {
                action: 'approveAccount',
                auditId: auditId
              }
            });

            if (result.result.success) {
              wx.showToast({
                title: '审核通过',
                icon: 'success'
              });
              this.loadAuditList();
            } else {
              wx.showToast({
                title: result.result.message || '操作失败',
                icon: 'none'
              });
            }
          } catch (err) {
            console.error('审核通过失败:', err);
            wx.showToast({
              title: '网络错误',
              icon: 'none'
            });
          }
        }
      }
    });
  },

  handleReject(e) {
    const auditId = e.currentTarget.dataset.id;
    this.setData({
      currentAuditId: auditId,
      showRejectModal: true,
      rejectReason: ''
    });
  },

  onRejectReasonInput(e) {
    this.setData({ rejectReason: e.detail.value });
  },

  closeRejectModal() {
    this.setData({
      showRejectModal: false,
      rejectReason: '',
      currentAuditId: ''
    });
  },

  async confirmReject() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'rejectAccount',
          auditId: this.data.currentAuditId,
          rejectReason: this.data.rejectReason
        }
      });

      if (result.result.success) {
        wx.showToast({
          title: '已拒绝',
          icon: 'success'
        });
        this.closeRejectModal();
        this.loadAuditList();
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
