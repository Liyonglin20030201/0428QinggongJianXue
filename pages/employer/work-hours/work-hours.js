const app = getApp();

Page({
  data: {
    currentTab: 'pending',
    groups: [],
    loading: true,
    showDetail: false,
    currentStudent: {},
    currentJob: {},
    remark: '',
    confirmedCount: 0,
    confirmedTotalHours: 0,
    confirmedTotalSalary: 0,
    settling: false
  },

  onShow() {
    this.loadWorkHours();
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      currentTab: tab,
      groups: []
    });
    this.loadWorkHours();
  },

  async loadWorkHours() {
    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'employer',
        data: {
          action: 'getWorkHours',
          status: this.data.currentTab
        }
      });

      if (result.result.success) {
        this.setData({
          groups: result.result.data.groups,
          confirmedCount: result.result.data.confirmedCount || 0,
          confirmedTotalHours: result.result.data.confirmedTotalHours || 0,
          confirmedTotalSalary: result.result.data.confirmedTotalSalary || 0
        });
      }
    } catch (err) {
      console.error('获取工时记录失败:', err);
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
      pending: '待确认',
      confirmed: '已确认',
      settled: '已结算'
    };
    return statusMap[status] || status;
  },

  viewDetail(e) {
    const jobId = e.currentTarget.dataset.jobId;
    const studentId = e.currentTarget.dataset.studentId;

    const group = this.data.groups.find(g => g.jobId === jobId);
    const student = group ? group.students.find(s => s.studentId === studentId) : null;

    if (student) {
      this.setData({
        showDetail: true,
        currentStudent: student,
        currentJob: {
          jobTitle: group.jobTitle,
          salary: group.salary
        },
        remark: ''
      });
    }
  },

  closeDetail() {
    this.setData({
      showDetail: false,
      currentStudent: {},
      currentJob: {},
      remark: ''
    });
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value });
  },

  confirmHours(e) {
    const jobId = e.currentTarget.dataset.jobId;
    const studentId = e.currentTarget.dataset.studentId;
    this.doConfirmHours(jobId, studentId, '');
  },

  confirmHoursFromDetail() {
    this.doConfirmHours(
      this.data.currentJob.jobId,
      this.data.currentStudent.studentId,
      this.data.remark
    );
  },

  async doConfirmHours(jobId, studentId, remark) {
    wx.showModal({
      title: '提示',
      content: '确定要确认该学生的工时吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await wx.cloud.callFunction({
              name: 'employer',
              data: {
                action: 'confirmWorkHours',
                jobId: jobId,
                studentId: studentId,
                remark: remark
              }
            });

            if (result.result.success) {
              wx.showToast({
                title: '已确认',
                icon: 'success'
              });
              this.closeDetail();
              this.loadWorkHours();
            } else {
              wx.showToast({
                title: result.result.message || '操作失败',
                icon: 'none'
              });
            }
          } catch (err) {
            console.error('确认工时失败:', err);
            wx.showToast({
              title: '网络错误',
              icon: 'none'
            });
          }
        }
      }
    });
  },

  submitSettlement() {
    wx.showModal({
      title: '提示',
      content: '确定要提交工资结算吗？提交后将不可修改。',
      success: async (res) => {
        if (res.confirm) {
          this.setData({ settling: true });

          try {
            const result = await wx.cloud.callFunction({
              name: 'employer',
              data: {
                action: 'submitSettlement'
              }
            });

            if (result.result.success) {
              wx.showToast({
                title: '提交成功',
                icon: 'success'
              });
              this.loadWorkHours();
            } else {
              wx.showToast({
                title: result.result.message || '提交失败',
                icon: 'none'
              });
            }
          } catch (err) {
            console.error('提交结算失败:', err);
            wx.showToast({
              title: '网络错误',
              icon: 'none'
            });
          } finally {
            this.setData({ settling: false });
          }
        }
      }
    });
  },

  preventTouchMove() {
    return false;
  }
});
