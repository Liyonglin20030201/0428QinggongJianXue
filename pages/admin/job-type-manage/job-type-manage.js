const app = getApp();

Page({
  data: {
    jobTypes: [],
    loading: true,
    newTypeName: '',
    showEditModal: false,
    editValue: '',
    editTypeId: ''
  },

  onShow() {
    this.loadJobTypes();
  },

  async loadJobTypes() {
    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'getJobTypesWithCount'
        }
      });

      if (result.result.success) {
        this.setData({
          jobTypes: result.result.data
        });
      }
    } catch (err) {
      console.error('获取岗位类型失败:', err);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  onTypeNameInput(e) {
    this.setData({ newTypeName: e.detail.value });
  },

  async addJobType() {
    const { newTypeName } = this.data;
    if (!newTypeName.trim()) {
      wx.showToast({ title: '请输入岗位类型名称', icon: 'none' });
      return;
    }

    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'addJobType',
          name: newTypeName.trim()
        }
      });

      if (result.result.success) {
        wx.showToast({ title: '添加成功', icon: 'success' });
        this.setData({ newTypeName: '' });
        this.loadJobTypes();
      } else {
        wx.showToast({ title: result.result.message || '添加失败', icon: 'none' });
      }
    } catch (err) {
      console.error('添加岗位类型失败:', err);
      wx.showToast({ title: '网络错误', icon: 'none' });
    }
  },

  editType(e) {
    const { id, name } = e.currentTarget.dataset;
    this.setData({
      showEditModal: true,
      editValue: name,
      editTypeId: id
    });
  },

  deleteType(e) {
    const { id } = e.currentTarget.dataset;
    wx.showModal({
      title: '提示',
      content: '确定要删除该岗位类型吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await wx.cloud.callFunction({
              name: 'admin',
              data: {
                action: 'deleteJobType',
                typeId: id
              }
            });

            if (result.result.success) {
              wx.showToast({ title: '删除成功', icon: 'success' });
              this.loadJobTypes();
            } else {
              wx.showToast({ title: result.result.message || '删除失败', icon: 'none' });
            }
          } catch (err) {
            console.error('删除岗位类型失败:', err);
            wx.showToast({ title: '网络错误', icon: 'none' });
          }
        }
      }
    });
  },

  onEditValueInput(e) {
    this.setData({ editValue: e.detail.value });
  },

  closeEditModal() {
    this.setData({
      showEditModal: false,
      editValue: '',
      editTypeId: ''
    });
  },

  async confirmEdit() {
    const { editTypeId, editValue } = this.data;

    if (!editValue.trim()) {
      wx.showToast({ title: '请输入岗位类型名称', icon: 'none' });
      return;
    }

    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'updateJobType',
          typeId: editTypeId,
          name: editValue.trim()
        }
      });

      if (result.result.success) {
        wx.showToast({ title: '修改成功', icon: 'success' });
        this.closeEditModal();
        this.loadJobTypes();
      } else {
        wx.showToast({ title: result.result.message || '修改失败', icon: 'none' });
      }
    } catch (err) {
      console.error('修改岗位类型失败:', err);
      wx.showToast({ title: '网络错误', icon: 'none' });
    }
  },

  preventTouchMove() {
    return false;
  }
});
