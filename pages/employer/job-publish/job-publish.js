const app = getApp();

Page({
  data: {
    isEdit: false,
    jobId: '',
    jobTypes: [],
    typeIndex: null,
    formData: {
      title: '',
      totalCount: '',
      salary: '',
      location: '',
      workTime: '',
      deadline: '',
      urgent: false,
      responsibilities: '',
      requirements: '',
      contactPerson: '',
      contactPhone: '',
      contactEmail: ''
    },
    loading: false
  },

  onLoad(options) {
    if (options.id) {
      this.setData({
        isEdit: true,
        jobId: options.id
      });
      this.loadJobDetail();
    }
    this.loadJobTypes();
  },

  async loadJobTypes() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'common',
        data: {
          action: 'getJobTypes'
        }
      });

      if (result.result.success) {
        this.setData({
          jobTypes: result.result.data
        });
      }
    } catch (err) {
      console.error('获取岗位类型失败:', err);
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
        const job = result.result.data;
        const typeIndex = this.data.jobTypes.findIndex(t => t._id === job.typeId);
        
        this.setData({
          typeIndex: typeIndex >= 0 ? typeIndex : null,
          'formData.title': job.title,
          'formData.totalCount': job.totalCount,
          'formData.salary': job.salary,
          'formData.location': job.location,
          'formData.workTime': job.workTime,
          'formData.deadline': job.deadline,
          'formData.urgent': job.urgent,
          'formData.responsibilities': job.responsibilities,
          'formData.requirements': job.requirements,
          'formData.contactPerson': job.contactPerson,
          'formData.contactPhone': job.contactPhone,
          'formData.contactEmail': job.contactEmail
        });
      }
    } catch (err) {
      console.error('获取岗位详情失败:', err);
    }
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({
      [`formData.${field}`]: e.detail.value
    });
  },

  onTypeChange(e) {
    this.setData({
      typeIndex: e.detail.value
    });
  },

  onDeadlineChange(e) {
    this.setData({
      'formData.deadline': e.detail.value
    });
  },

  onUrgentChange(e) {
    this.setData({
      'formData.urgent': e.detail.value.length > 0
    });
  },

  validateForm() {
    const { formData, typeIndex, jobTypes } = this.data;

    if (!formData.title.trim()) {
      wx.showToast({ title: '请输入岗位名称', icon: 'none' });
      return false;
    }
    if (typeIndex === null) {
      wx.showToast({ title: '请选择岗位类型', icon: 'none' });
      return false;
    }
    if (!formData.totalCount || parseInt(formData.totalCount) <= 0) {
      wx.showToast({ title: '请输入有效的招聘人数', icon: 'none' });
      return false;
    }
    if (!formData.salary || parseFloat(formData.salary) <= 0) {
      wx.showToast({ title: '请输入有效的工资标准', icon: 'none' });
      return false;
    }
    if (!formData.location.trim()) {
      wx.showToast({ title: '请输入工作地点', icon: 'none' });
      return false;
    }
    if (!formData.workTime.trim()) {
      wx.showToast({ title: '请输入工作时间', icon: 'none' });
      return false;
    }
    if (!formData.responsibilities.trim()) {
      wx.showToast({ title: '请输入岗位职责', icon: 'none' });
      return false;
    }
    if (!formData.requirements.trim()) {
      wx.showToast({ title: '请输入任职要求', icon: 'none' });
      return false;
    }

    return true;
  },

  async submitJob() {
    if (!this.validateForm()) return;

    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'employer',
        data: {
          action: this.data.isEdit ? 'updateJob' : 'publishJob',
          jobId: this.data.isEdit ? this.data.jobId : null,
          jobData: {
            ...this.data.formData,
            typeId: this.data.jobTypes[this.data.typeIndex]._id,
            typeName: this.data.jobTypes[this.data.typeIndex].name,
            totalCount: parseInt(this.data.formData.totalCount),
            salary: parseFloat(this.data.formData.salary)
          }
        }
      });

      if (result.result.success) {
        wx.showToast({
          title: this.data.isEdit ? '保存成功' : '发布成功',
          icon: 'success'
        });

        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      } else {
        wx.showToast({
          title: result.result.message || '操作失败',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('操作失败:', err);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  goBack() {
    wx.navigateBack();
  }
});
