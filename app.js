App({
  globalData: {
    userInfo: null,
    userType: null,
    openid: null
  },

  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: 'your-env-id',
        traceUser: true
      });
    }

    this.checkLoginStatus();
  },

  checkLoginStatus: function() {
    const userInfo = wx.getStorageSync('userInfo');
    const userType = wx.getStorageSync('userType');
    const openid = wx.getStorageSync('openid');
    
    if (userInfo && userType && openid) {
      this.globalData.userInfo = userInfo;
      this.globalData.userType = userType;
      this.globalData.openid = openid;
      
      this.redirectToHome(userType);
    }
  },

  redirectToHome: function(userType) {
    let url = '';
    switch(userType) {
      case 'student':
        url = '/pages/student/index/index';
        break;
      case 'employer':
        url = '/pages/employer/index/index';
        break;
      case 'admin':
        url = '/pages/admin/index/index';
        break;
      default:
        url = '/pages/login/login';
    }
    wx.redirectTo({ url });
  },

  logout: function() {
    wx.removeStorageSync('userInfo');
    wx.removeStorageSync('userType');
    wx.removeStorageSync('openid');
    this.globalData.userInfo = null;
    this.globalData.userType = null;
    this.globalData.openid = null;
    wx.redirectTo({
      url: '/pages/login/login'
    });
  }
});
