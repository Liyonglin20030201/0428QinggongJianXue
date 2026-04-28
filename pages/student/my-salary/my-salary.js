const app = getApp();

Page({
  data: {
    totalSalary: 0,
    totalHours: 0,
    settledCount: 0,
    months: [],
    monthIndex: 0,
    currentMonth: '',
    salaryRecords: [],
    loading: true,
    showDetail: false,
    selectedDetail: null
  },

  onLoad() {
    this.initMonths();
  },

  onShow() {
    this.loadSummary();
    this.loadSalaryRecords();
  },

  initMonths() {
    const now = new Date();
    const months = [];
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      months.push(`${year}年${month}月`);
    }
    this.setData({
      months,
      monthIndex: 0,
      currentMonth: months[0]
    });
  },

  async loadSummary() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'getSalarySummary'
        }
      });

      if (result.result.success) {
        this.setData({
          totalSalary: result.result.data.totalSalary,
          totalHours: result.result.data.totalHours,
          settledCount: result.result.data.settledCount
        });
      }
    } catch (err) {
      console.error('获取工资统计失败:', err);
    }
  },

  onMonthChange(e) {
    const index = e.detail.value;
    this.setData({
      monthIndex: index,
      currentMonth: this.data.months[index]
    });
    this.loadSalaryRecords();
  },

  async loadSalaryRecords() {
    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'student',
        data: {
          action: 'getSalaryRecords',
          month: this.data.currentMonth
        }
      });

      if (result.result.success) {
        this.setData({
          salaryRecords: result.result.data
        });
      }
    } catch (err) {
      console.error('获取工资记录失败:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  getStatusText(status) {
    const statusMap = {
      pending: '待确认',
      settled: '已结算'
    };
    return statusMap[status] || status;
  },

  viewDetail(e) {
    const id = e.currentTarget.dataset.id;
    const record = this.data.salaryRecords.find(r => r._id === id);
    if (record) {
      this.setData({
        selectedDetail: record,
        showDetail: true
      });
    }
  },

  closeDetail() {
    this.setData({
      showDetail: false,
      selectedDetail: null
    });
  },

  preventTouchMove() {
    return false;
  }
});
