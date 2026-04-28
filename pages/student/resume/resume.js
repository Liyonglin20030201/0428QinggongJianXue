const app = getApp();

Page({
  data: {
    resume: {},
    politicalStatus: ['中共党员', '中共预备党员', '共青团员', '群众', '其他'],
    politicalIndex: null,
    loading: false
  },

  onLoad() {
    this.loadResume();
  },

  onShow() {
    this.loadUserBasicInfo();
  },

  loadUserBasicInfo() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.setData({
        'resume.name': userInfo.name,
        'resume.studentId': userInfo.studentId,
        'resume.departmentName': userInfo.departmentName,
        'resume.majorName': userInfo.majorName,
        'resume.grade': userInfo.grade,
        'resume.phone': userInfo.phone || this.data.resume.phone,
        'resume.email': userInfo.email || this.data.resume.email
      });
    }
  },

  async loadResume() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'getResume'
        }
      });

      if (result.result.success && result.result.data) {
        const resume = result.result.data;
        const politicalIndex = this.data.politicalStatus.indexOf(resume.politicalStatus);
        
        this.setData({
          resume,
          politicalIndex: politicalIndex >= 0 ? politicalIndex : null
        });
      }
      
      this.loadUserBasicInfo();
    } catch (err) {
      console.error('获取简历失败:', err);
    }
  },

  onGenderChange(e) {
    this.setData({
      'resume.gender': e.detail.value
    });
  },

  onBirthdayChange(e) {
    this.setData({
      'resume.birthday': e.detail.value
    });
  },

  onPoliticalChange(e) {
    const index = e.detail.value;
    this.setData({
      politicalIndex: index,
      'resume.politicalStatus': this.data.politicalStatus[index]
    });
  },

  onPhoneInput(e) {
    this.setData({
      'resume.phone': e.detail.value
    });
  },

  onEmailInput(e) {
    this.setData({
      'resume.email': e.detail.value
    });
  },

  onAddressInput(e) {
    this.setData({
      'resume.address': e.detail.value
    });
  },

  onSkillsInput(e) {
    this.setData({
      'resume.skills': e.detail.value
    });
  },

  onExperienceInput(e) {
    this.setData({
      'resume.experience': e.detail.value
    });
  },

  onIntroductionInput(e) {
    this.setData({
      'resume.introduction': e.detail.value
    });
  },

  async saveResume() {
    const { resume } = this.data;

    if (!resume.phone) {
      wx.showToast({ title: '请输入联系电话', icon: 'none' });
      return;
    }

    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'saveResume',
          resume: resume
        }
      });

      if (result.result.success) {
        wx.showToast({
          title: '保存成功',
          icon: 'success'
        });

        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      } else {
        wx.showToast({
          title: result.result.message || '保存失败',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('保存简历失败:', err);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  }
});
