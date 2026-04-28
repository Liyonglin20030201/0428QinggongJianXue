const app = getApp();

Page({
  data: {
    jobTypes: [],
    selectedTypeIndex: null,
    keyword: '',
    jobs: [],
    page: 1,
    pageSize: 10,
    hasMore: true,
    loading: false
  },

  onLoad() {
    this.loadJobTypes();
    this.loadJobs();
  },

  onPullDownRefresh() {
    this.setData({
      page: 1,
      hasMore: true,
      jobs: []
    });
    this.loadJobs().then(() => {
      wx.stopPullDownRefresh();
    });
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
          jobTypes: [{ _id: '', name: '全部' }, ...result.result.data]
        });
      }
    } catch (err) {
      console.error('获取岗位类型失败:', err);
    }
  },

  selectType(e) {
    const index = e.currentTarget.dataset.index;
    this.setData({
      selectedTypeIndex: index === this.data.selectedTypeIndex ? null : index,
      page: 1,
      jobs: [],
      hasMore: true
    });
    this.loadJobs();
  },

  resetFilter() {
    this.setData({
      selectedTypeIndex: null,
      keyword: '',
      page: 1,
      jobs: [],
      hasMore: true
    });
    this.loadJobs();
  },

  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value });
  },

  searchJobs() {
    this.setData({
      page: 1,
      jobs: [],
      hasMore: true
    });
    this.loadJobs();
  },

  async loadJobs() {
    if (this.data.loading || !this.data.hasMore) return;

    this.setData({ loading: true });

    try {
      const selectedType = this.data.selectedTypeIndex !== null 
        ? this.data.jobTypes[this.data.selectedTypeIndex] 
        : null;

      const result = await wx.cloud.callFunction({
        name: 'job',
        data: {
          action: 'getJobList',
          typeId: selectedType && selectedType._id ? selectedType._id : null,
          keyword: this.data.keyword,
          page: this.data.page,
          pageSize: this.data.pageSize
        }
      });

      if (result.result.success) {
        const newJobs = result.result.data;
        const hasMore = newJobs.length === this.data.pageSize;

        this.setData({
          jobs: this.data.page === 1 ? newJobs : [...this.data.jobs, ...newJobs],
          hasMore,
          page: this.data.page + 1
        });
      }
    } catch (err) {
      console.error('获取岗位列表失败:', err);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  loadMore() {
    this.loadJobs();
  },

  viewJobDetail(e) {
    const jobId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/student/job-detail/job-detail?id=${jobId}`
    });
  }
});
