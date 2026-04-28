const app = getApp();

Page({
  data: {
    logoUrl: '/images/logo.png',
    currentType: 'student',
    studentId: '',
    employerId: '',
    adminAccount: '',
    password: '',
    loading: false
  },

  selectType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      currentType: type
    });
  },

  onStudentIdInput(e) {
    this.setData({ studentId: e.detail.value });
  },

  onEmployerIdInput(e) {
    this.setData({ employerId: e.detail.value });
  },

  onAdminAccountInput(e) {
    this.setData({ adminAccount: e.detail.value });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  async handleLogin() {
    const { currentType, studentId, employerId, adminAccount, password } = this.data;

    if (!password) {
      wx.showToast({
        title: '请输入密码',
        icon: 'none'
      });
      return;
    }

    if (currentType === 'student' && !studentId) {
      wx.showToast({
        title: '请输入学号',
        icon: 'none'
      });
      return;
    }

    if (currentType === 'employer' && !employerId) {
      wx.showToast({
        title: '请输入单位编号',
        icon: 'none'
      });
      return;
    }

    if (currentType === 'admin' && !adminAccount) {
      wx.showToast({
        title: '请输入管理员账号',
        icon: 'none'
      });
      return;
    }

    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'login',
        data: {
          userType: currentType,
          studentId: currentType === 'student' ? studentId : null,
          employerId: currentType === 'employer' ? employerId : null,
          adminAccount: currentType === 'admin' ? adminAccount : null,
          password: password
        }
      });

      const res = result.result;

      if (res.success) {
        wx.setStorageSync('userInfo', res.userInfo);
        wx.setStorageSync('userType', currentType);
        wx.setStorageSync('openid', res.openid);

        app.globalData.userInfo = res.userInfo;
        app.globalData.userType = currentType;
        app.globalData.openid = res.openid;

        wx.showToast({
          title: '登录成功',
          icon: 'success'
        });

        setTimeout(() => {
          app.redirectToHome(currentType);
        }, 1500);
      } else {
        wx.showToast({
          title: res.message || '登录失败',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('登录失败:', err);
      wx.showToast({
        title: '网络错误，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  }
});
