const app = getApp();

Page({
  data: {
    departments: [],
    loading: true,
    newDepartmentName: '',
    newMajorName: '',
    addingMajorForId: null,
    showEditModal: false,
    editType: '',
    editValue: '',
    editDepartmentId: '',
    editMajorId: ''
  },

  onShow() {
    this.loadDepartments();
  },

  async loadDepartments() {
    this.setData({ loading: true });

    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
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
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  onDepartmentNameInput(e) {
    this.setData({ newDepartmentName: e.detail.value });
  },

  onMajorNameInput(e) {
    this.setData({ newMajorName: e.detail.value });
  },

  async addDepartment() {
    const { newDepartmentName } = this.data;
    if (!newDepartmentName.trim()) {
      wx.showToast({ title: '请输入院系名称', icon: 'none' });
      return;
    }

    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'addDepartment',
          name: newDepartmentName.trim()
        }
      });

      if (result.result.success) {
        wx.showToast({ title: '添加成功', icon: 'success' });
        this.setData({ newDepartmentName: '' });
        this.loadDepartments();
      } else {
        wx.showToast({ title: result.result.message || '添加失败', icon: 'none' });
      }
    } catch (err) {
      console.error('添加院系失败:', err);
      wx.showToast({ title: '网络错误', icon: 'none' });
    }
  },

  editDepartment(e) {
    const { id, name } = e.currentTarget.dataset;
    this.setData({
      showEditModal: true,
      editType: 'department',
      editValue: name,
      editDepartmentId: id,
      editMajorId: ''
    });
  },

  deleteDepartment(e) {
    const { id } = e.currentTarget.dataset;
    wx.showModal({
      title: '提示',
      content: '删除院系将同时删除其下所有专业，确定要删除吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await wx.cloud.callFunction({
              name: 'admin',
              data: {
                action: 'deleteDepartment',
                departmentId: id
              }
            });

            if (result.result.success) {
              wx.showToast({ title: '删除成功', icon: 'success' });
              this.loadDepartments();
            } else {
              wx.showToast({ title: result.result.message || '删除失败', icon: 'none' });
            }
          } catch (err) {
            console.error('删除院系失败:', err);
            wx.showToast({ title: '网络错误', icon: 'none' });
          }
        }
      }
    });
  },

  editMajor(e) {
    const { departmentId, majorId, majorName } = e.currentTarget.dataset;
    this.setData({
      showEditModal: true,
      editType: 'major',
      editValue: majorName,
      editDepartmentId: departmentId,
      editMajorId: majorId
    });
  },

  deleteMajor(e) {
    const { departmentId, majorId } = e.currentTarget.dataset;
    wx.showModal({
      title: '提示',
      content: '确定要删除该专业吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await wx.cloud.callFunction({
              name: 'admin',
              data: {
                action: 'deleteMajor',
                departmentId: departmentId,
                majorId: majorId
              }
            });

            if (result.result.success) {
              wx.showToast({ title: '删除成功', icon: 'success' });
              this.loadDepartments();
            } else {
              wx.showToast({ title: result.result.message || '删除失败', icon: 'none' });
            }
          } catch (err) {
            console.error('删除专业失败:', err);
            wx.showToast({ title: '网络错误', icon: 'none' });
          }
        }
      }
    });
  },

  showAddMajor(e) {
    const { departmentId } = e.currentTarget.dataset;
    this.setData({
      addingMajorForId: departmentId,
      newMajorName: ''
    });
  },

  cancelAddMajor() {
    this.setData({
      addingMajorForId: null,
      newMajorName: ''
    });
  },

  async confirmAddMajor(e) {
    const { departmentId } = e.currentTarget.dataset;
    const { newMajorName } = this.data;

    if (!newMajorName.trim()) {
      wx.showToast({ title: '请输入专业名称', icon: 'none' });
      return;
    }

    try {
      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: {
          action: 'addMajor',
          departmentId: departmentId,
          name: newMajorName.trim()
        }
      });

      if (result.result.success) {
        wx.showToast({ title: '添加成功', icon: 'success' });
        this.setData({
          addingMajorForId: null,
          newMajorName: ''
        });
        this.loadDepartments();
      } else {
        wx.showToast({ title: result.result.message || '添加失败', icon: 'none' });
      }
    } catch (err) {
      console.error('添加专业失败:', err);
      wx.showToast({ title: '网络错误', icon: 'none' });
    }
  },

  onEditValueInput(e) {
    this.setData({ editValue: e.detail.value });
  },

  closeEditModal() {
    this.setData({
      showEditModal: false,
      editType: '',
      editValue: '',
      editDepartmentId: '',
      editMajorId: ''
    });
  },

  async confirmEdit() {
    const { editType, editValue, editDepartmentId, editMajorId } = this.data;

    if (!editValue.trim()) {
      wx.showToast({ title: '请输入名称', icon: 'none' });
      return;
    }

    try {
      let action, data;
      if (editType === 'department') {
        action = 'updateDepartment';
        data = {
          departmentId: editDepartmentId,
          name: editValue.trim()
        };
      } else {
        action = 'updateMajor';
        data = {
          departmentId: editDepartmentId,
          majorId: editMajorId,
          name: editValue.trim()
        };
      }

      const result = await wx.cloud.callFunction({
        name: 'admin',
        data: { action, ...data }
      });

      if (result.result.success) {
        wx.showToast({ title: '修改成功', icon: 'success' });
        this.closeEditModal();
        this.loadDepartments();
      } else {
        wx.showToast({ title: result.result.message || '修改失败', icon: 'none' });
      }
    } catch (err) {
      console.error('修改失败:', err);
      wx.showToast({ title: '网络错误', icon: 'none' });
    }
  },

  preventTouchMove() {
    return false;
  }
});
