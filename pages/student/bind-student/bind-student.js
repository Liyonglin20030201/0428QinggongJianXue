const app = getApp();

Page({
  data: {
    name: '',
    studentId: '',
    departments: [],
    departmentIndex: null,
    majors: [],
    majorIndex: null,
    years: [],
    yearIndex: null,
    phone: '',
    email: '',
    skills: '',
    experience: '',
    introduction: '',
    loading: false,
    isBound: false
  },

  onLoad() {
    this.initYears();
    this.loadDepartments();
    this.loadUserInfo();
  },

  initYears() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = currentYear; i >= currentYear - 10; i--) {
      years.push(i + '级');
    }
    this.setData({ years });
  },

  async loadDepartments() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'common',
        data: {
          action: 'getDepartments'
        }
      });

      if (result.result.success) {
        this.setData({
          departments: result.result.data
        });
      }
    } catch (err) {
      console.error('获取院系列表失败:', err);
    }
  },

  loadUserInfo() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo && userInfo.studentId) {
      this.setData({
        name: userInfo.name || '',
        studentId: userInfo.studentId || '',
        phone: userInfo.phone || '',
        email: userInfo.email || '',
        skills: userInfo.skills || '',
        experience: userInfo.experience || '',
        introduction: userInfo.introduction || '',
        isBound: true
      });
    }
  },

  onNameInput(e) {
    this.setData({ name: e.detail.value });
  },

  onStudentIdInput(e) {
    this.setData({ studentId: e.detail.value });
  },

  onDepartmentChange(e) {
    const index = e.detail.value;
    this.setData({
      departmentIndex: index,
      majorIndex: null,
      majors: this.data.departments[index].majors || []
    });
  },

  onMajorChange(e) {
    this.setData({
      majorIndex: e.detail.value
    });
  },

  onYearChange(e) {
    this.setData({
      yearIndex: e.detail.value
    });
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value });
  },

  onEmailInput(e) {
    this.setData({ email: e.detail.value });
  },

  onSkillsInput(e) {
    this.setData({ skills: e.detail.value });
  },

  onExperienceInput(e) {
    this.setData({ experience: e.detail.value });
  },

  onIntroductionInput(e) {
    this.setData({ introduction: e.detail.value });
  },

  async submitBind() {
    const { name, studentId, departmentIndex, majorIndex, yearIndex, phone, email, skills, experience, introduction, departments, majors, years } = this.data;

    if (!name.trim()) {
      wx.showToast({ title: '请输入姓名', icon: 'none' });
      return;
    }
    if (!studentId.trim()) {
      wx.showToast({ title: '请输入学号', icon: 'none' });
      return;
    }
    if (departmentIndex === null) {
      wx.showToast({ title: '请选择院系', icon: 'none' });
      return;
    }
    if (majorIndex === null) {
      wx.showToast({ title: '请选择专业', icon: 'none' });
      return;
    }
    if (yearIndex === null) {
      wx.showToast({ title: '请选择入学年份', icon: 'none' });
      return;
    }
    if (!phone.trim()) {
      wx.showToast({ title: '请输入联系电话', icon: 'none' });
      return;
    }

    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'bindStudent',
          name: name.trim(),
          studentId: studentId.trim(),
          departmentId: departments[departmentIndex]._id,
          departmentName: departments[departmentIndex].name,
          majorId: majors[majorIndex]._id,
          majorName: majors[majorIndex].name,
          grade: years[yearIndex],
          phone: phone.trim(),
          email: email.trim(),
          skills: skills.trim(),
          experience: experience.trim(),
          introduction: introduction.trim()
        }
      });

      const res = result.result;
      if (res.success) {
        const userInfo = wx.getStorageSync('userInfo') || {};
        Object.assign(userInfo, res.data);
        wx.setStorageSync('userInfo', userInfo);

        wx.showToast({
          title: this.data.isBound ? '更新成功' : '绑定成功',
          icon: 'success'
        });

        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      } else {
        wx.showToast({
          title: res.message || '操作失败',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('绑定失败:', err);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  }
});
