const app = getApp();

Page({
  data: {
    formData: {
      title: '',
      content: '',
      type: 'system'
    },
    announcements: [],
    loading: true,
    publishing: false
  },

  onShow() {
    this.loadAnnouncements();
  },

  async loadAnnouncements() {
    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'getAnnouncements'
        }
      });

      if (result.result.success) {
        this.setData({
          announcements: result.result.data
        });
      }
    } catch (err) {
      console.error('获取公告列表失败:', err);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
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
      'formData.type': e.detail.value
    });
  },

  getTypeText(type) {
    const typeMap = {
      system: '系统公告',
      job: '岗位公告',
      urgent: '紧急通知'
    };
    return typeMap[type] || type;
  },

  async publishAnnouncement() {
    const { formData } = this.data;

    if (!formData.title.trim()) {
      wx.showToast({ title: '请输入公告标题', icon: 'none' });
      return;
    }
    if (!formData.content.trim()) {
      wx.showToast({ title: '请输入公告内容', icon: 'none' });
      return;
    }

    this.setData({ publishing: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'publishAnnouncement',
          title: formData.title.trim(),
          content: formData.content.trim(),
          type: formData.type
        }
      });

      if (result.result.success) {
        wx.showToast({
          title: '发布成功',
          icon: 'success'
        });
        this.setData({
          'formData.title': '',
          'formData.content': '',
          'formData.type': 'system'
        });
        this.loadAnnouncements();
      } else {
        wx.showToast({
          title: result.result.message || '发布失败',
          icon: 'none'
        });
      }
    } catch (err) {
      console.error('发布公告失败:', err);
      wx.showToast({
        title: '网络错误',
        icon: 'none'
      });
    } finally {
      this.setData({ publishing: false });
    }
  },

  editAnnouncement(e) {
    const { id } = e.currentTarget.dataset;
    const announcement = this.data.announcements.find(a => a._id === id);
    
    if (announcement) {
      this.setData({
        'formData.title': announcement.title,
        'formData.content': announcement.content,
        'formData.type': announcement.type
      });
      wx.pageScrollTo({
        selector: '.publish-section',
        duration: 300
      });
    }
  },

  deleteAnnouncement(e) {
    const { id } = e.currentTarget.dataset;
    wx.showModal({
      title: '提示',
      content: '确定要删除该公告吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await wx.cloud.callFunction({
              name: 'admin',
              data: {
                action: 'deleteAnnouncement',
                announcementId: id
              }
            });

            if (result.result.success) {
              wx.showToast({
                title: '删除成功',
                icon: 'success'
              });
              this.loadAnnouncements();
            } else {
              wx.showToast({
                title: result.result.message || '删除失败',
                icon: 'none'
              });
            }
          } catch (err) {
            console.error('删除公告失败:', err);
            wx.showToast({
              title: '网络错误',
              icon: 'none'
            });
          }
        }
      }
    });
  }
});
