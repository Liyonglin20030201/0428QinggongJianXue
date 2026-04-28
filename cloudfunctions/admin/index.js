const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { action, ...params } = event

  try {
    const adminResult = await db.collection('admins')
      .where({
        openid: wxContext.OPENID
      })
      .get()

    if (adminResult.data.length === 0) {
      return {
        success: false,
        message: '请先登录'
      }
    }

    switch (action) {
      case 'getDashboardStats':
        return await getDashboardStats()
      case 'getPendingAudits':
        return await getPendingAudits(params.limit)
      case 'getDepartments':
        return await getDepartments()
      case 'addDepartment':
        return await addDepartment(params.name)
      case 'updateDepartment':
        return await updateDepartment(params.departmentId, params.name)
      case 'deleteDepartment':
        return await deleteDepartment(params.departmentId)
      case 'addMajor':
        return await addMajor(params.departmentId, params.name)
      case 'updateMajor':
        return await updateMajor(params.departmentId, params.majorId, params.name)
      case 'deleteMajor':
        return await deleteMajor(params.departmentId, params.majorId)
      case 'getAuditList':
        return await getAuditList(params.status, params.userType)
      case 'approveAccount':
        return await approveAccount(params.auditId)
      case 'rejectAccount':
        return await rejectAccount(params.auditId, params.rejectReason)
      case 'getJobTypesWithCount':
        return await getJobTypesWithCount()
      case 'addJobType':
        return await addJobType(params.name)
      case 'updateJobType':
        return await updateJobType(params.typeId, params.name)
      case 'deleteJobType':
        return await deleteJobType(params.typeId)
      case 'getAnnouncements':
        return await getAnnouncements()
      case 'publishAnnouncement':
        return await publishAnnouncement(params)
      case 'deleteAnnouncement':
        return await deleteAnnouncement(params.announcementId)
      case 'getStatistics':
        return await getStatistics()
      default:
        return {
          success: false,
          message: '无效的操作'
        }
    }
  } catch (err) {
    console.error('管理员端云函数执行失败:', err)
    return {
      success: false,
      message: '操作失败，请稍后重试',
      error: err
    }
  }
}

async function getDashboardStats() {
  const studentsCount = await db.collection('students').count()
  const employersCount = await db.collection('employers').count()
  const jobsCount = await db.collection('jobs').count()
  const applicationsCount = await db.collection('applications').count()

  const pendingCount = await db.collection('students')
    .where({
      status: 'pending'
    })
    .count()

  const pendingEmployers = await db.collection('employers')
    .where({
      status: 'pending'
    })
    .count()

  return {
    success: true,
    data: {
      totalStudents: studentsCount.total,
      totalEmployers: employersCount.total,
      activeJobs: 0,
      pendingAudits: pendingCount.total + pendingEmployers.total
    }
  }
}

async function getPendingAudits(limit) {
  const studentsResult = await db.collection('students')
    .where({
      status: 'pending'
    })
    .orderBy('createTime', 'desc')
    .limit(limit || 5)
    .get()

  const employersResult = await db.collection('employers')
    .where({
      status: 'pending'
    })
    .orderBy('createTime', 'desc')
    .limit(limit || 5)
    .get()

  const allPending = [
    ...studentsResult.data.map(s => ({
      ...s,
      userType: 'student',
      _id: s._id
    })),
    ...employersResult.data.map(e => ({
      ...e,
      userType: 'employer',
      _id: e._id
    }))
  ]

  allPending.sort((a, b) => new Date(b.createTime) - new Date(a.createTime))

  return {
    success: true,
    data: allPending.slice(0, limit || 5).map(item => ({
      ...item,
      createTime: formatDate(item.createTime)
    }))
  }
}

async function getDepartments() {
  const result = await db.collection('departments')
    .orderBy('createTime', 'asc')
    .get()

  return {
    success: true,
    data: result.data
  }
}

async function addDepartment(name) {
  const existingResult = await db.collection('departments')
    .where({
      name: name
    })
    .get()

  if (existingResult.data.length > 0) {
    return {
      success: false,
      message: '该院系已存在'
    }
  }

  await db.collection('departments').add({
    data: {
      name: name,
      majors: [],
      createTime: db.serverDate(),
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '添加成功'
  }
}

async function updateDepartment(departmentId, name) {
  const existingResult = await db.collection('departments')
    .where({
      name: name,
      _id: _.neq(departmentId)
    })
    .get()

  if (existingResult.data.length > 0) {
    return {
      success: false,
      message: '该院系名称已存在'
    }
  }

  await db.collection('departments').doc(departmentId).update({
    data: {
      name: name,
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '修改成功'
  }
}

async function deleteDepartment(departmentId) {
  await db.collection('departments').doc(departmentId).remove()

  return {
    success: true,
    message: '删除成功'
  }
}

async function addMajor(departmentId, name) {
  const deptResult = await db.collection('departments').doc(departmentId).get()

  if (!deptResult.data) {
    return {
      success: false,
      message: '院系不存在'
    }
  }

  const majors = deptResult.data.majors || []

  if (majors.some(m => m.name === name)) {
    return {
      success: false,
      message: '该专业已存在'
    }
  }

  const newMajor = {
    _id: `major_${Date.now()}`,
    name: name,
    createTime: db.serverDate()
  }

  await db.collection('departments').doc(departmentId).update({
    data: {
      majors: _.push(newMajor),
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '添加成功'
  }
}

async function updateMajor(departmentId, majorId, name) {
  const deptResult = await db.collection('departments').doc(departmentId).get()

  if (!deptResult.data) {
    return {
      success: false,
      message: '院系不存在'
    }
  }

  const majors = deptResult.data.majors || []
  const majorIndex = majors.findIndex(m => m._id === majorId)

  if (majorIndex === -1) {
    return {
      success: false,
      message: '专业不存在'
    }
  }

  if (majors.some(m => m.name === name && m._id !== majorId)) {
    return {
      success: false,
      message: '该专业名称已存在'
    }
  }

  majors[majorIndex].name = name
  majors[majorIndex].updateTime = db.serverDate()

  await db.collection('departments').doc(departmentId).update({
    data: {
      majors: majors,
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '修改成功'
  }
}

async function deleteMajor(departmentId, majorId) {
  const deptResult = await db.collection('departments').doc(departmentId).get()

  if (!deptResult.data) {
    return {
      success: false,
      message: '院系不存在'
    }
  }

  const majors = deptResult.data.majors || []
  const filteredMajors = majors.filter(m => m._id !== majorId)

  await db.collection('departments').doc(departmentId).update({
    data: {
      majors: filteredMajors,
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '删除成功'
  }
}

async function getAuditList(status, userType) {
  let allData = []

  if (!userType || userType === 'student') {
    let query = {}
    if (status) {
      query.status = status
    }

    const studentsResult = await db.collection('students')
      .where(query)
      .orderBy('createTime', 'desc')
      .get()

    allData.push(...studentsResult.data.map(s => ({
      ...s,
      userType: 'student'
    })))
  }

  if (!userType || userType === 'employer') {
    let query = {}
    if (status) {
      query.status = status
    }

    const employersResult = await db.collection('employers')
      .where(query)
      .orderBy('createTime', 'desc')
      .get()

    allData.push(...employersResult.data.map(e => ({
      ...e,
      userType: 'employer'
    })))
  }

  allData.sort((a, b) => new Date(b.createTime) - new Date(a.createTime))

  return {
    success: true,
    data: allData.map(item => ({
      ...item,
      createTime: formatDate(item.createTime)
    }))
  }
}

async function approveAccount(auditId) {
  let collection = 'students'

  const studentResult = await db.collection('students').doc(auditId).get()
  if (!studentResult.data) {
    collection = 'employers'
    const employerResult = await db.collection('employers').doc(auditId).get()
    if (!employerResult.data) {
      return {
        success: false,
        message: '审核记录不存在'
      }
    }
  }

  await db.collection(collection).doc(auditId).update({
    data: {
      status: 'approved',
      approveTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '审核通过'
  }
}

async function rejectAccount(auditId, rejectReason) {
  let collection = 'students'

  const studentResult = await db.collection('students').doc(auditId).get()
  if (!studentResult.data) {
    collection = 'employers'
    const employerResult = await db.collection('employers').doc(auditId).get()
    if (!employerResult.data) {
      return {
        success: false,
        message: '审核记录不存在'
      }
    }
  }

  await db.collection(collection).doc(auditId).update({
    data: {
      status: 'rejected',
      rejectReason: rejectReason || '',
      rejectTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '已拒绝'
  }
}

async function getJobTypesWithCount() {
  const result = await db.collection('job_types')
    .orderBy('createTime', 'asc')
    .get()

  const typesWithCount = []

  for (const type of result.data) {
    const jobCount = await db.collection('jobs')
      .where({
        typeId: type._id
      })
      .count()

    const applicationCount = await db.collection('applications')
      .where({
        jobId: _.in((await db.collection('jobs')
          .where({ typeId: type._id })
          .get()).data.map(j => j._id))
      })
      .count()

    typesWithCount.push({
      ...type,
      jobCount: jobCount.total,
      applicationCount: applicationCount.total
    })
  }

  return {
    success: true,
    data: typesWithCount
  }
}

async function addJobType(name) {
  const existingResult = await db.collection('job_types')
    .where({
      name: name
    })
    .get()

  if (existingResult.data.length > 0) {
    return {
      success: false,
      message: '该岗位类型已存在'
    }
  }

  await db.collection('job_types').add({
    data: {
      name: name,
      createTime: db.serverDate(),
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '添加成功'
  }
}

async function updateJobType(typeId, name) {
  const existingResult = await db.collection('job_types')
    .where({
      name: name,
      _id: _.neq(typeId)
    })
    .get()

  if (existingResult.data.length > 0) {
    return {
      success: false,
      message: '该岗位类型名称已存在'
    }
  }

  await db.collection('job_types').doc(typeId).update({
    data: {
      name: name,
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '修改成功'
  }
}

async function deleteJobType(typeId) {
  await db.collection('job_types').doc(typeId).remove()

  return {
    success: true,
    message: '删除成功'
  }
}

async function getAnnouncements() {
  const result = await db.collection('announcements')
    .orderBy('createTime', 'desc')
    .limit(50)
    .get()

  return {
    success: true,
    data: result.data.map(item => ({
      ...item,
      createTime: formatDate(item.createTime)
    }))
  }
}

async function publishAnnouncement(params) {
  const { title, content, type } = params

  await db.collection('announcements').add({
    data: {
      title: title,
      content: content,
      type: type || 'system',
      status: 'published',
      createTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '发布成功'
  }
}

async function deleteAnnouncement(announcementId) {
  await db.collection('announcements').doc(announcementId).remove()

  return {
    success: true,
    message: '删除成功'
  }
}

async function getStatistics() {
  const studentsCount = await db.collection('students').count()
  const employersCount = await db.collection('employers').count()
  const jobsCount = await db.collection('jobs').count()
  const applicationsCount = await db.collection('applications').count()

  const activeJobs = await db.collection('jobs')
    .where({ status: 'active' })
    .count()

  const closedJobs = await db.collection('jobs')
    .where({ status: 'closed' })
    .count()

  const urgentJobs = await db.collection('jobs')
    .where({ urgent: true, status: 'active' })
    .count()

  const pendingApps = await db.collection('applications')
    .where({ status: 'pending' })
    .count()

  const acceptedApps = await db.collection('applications')
    .where({ status: 'accepted' })
    .count()

  const rejectedApps = await db.collection('applications')
    .where({ status: 'rejected' })
    .count()

  const confirmedHours = await db.collection('sign_in_records')
    .where({ status: 'confirmed' })
    .get()

  let totalHours = 0
  for (const record of confirmedHours.data) {
    totalHours += record.workHours || 0
  }

  const jobTypesResult = await db.collection('job_types')
    .orderBy('createTime', 'asc')
    .limit(5)
    .get()

  const popularJobTypes = []
  for (const type of jobTypesResult.data) {
    const jobCount = await db.collection('jobs')
      .where({ typeId: type._id })
      .count()

    const jobs = await db.collection('jobs')
      .where({ typeId: type._id })
      .get()

    const jobIds = jobs.data.map(j => j._id)
    let applicationCount = 0
    if (jobIds.length > 0) {
      const appCount = await db.collection('applications')
        .where({ jobId: _.in(jobIds) })
        .count()
      applicationCount = appCount.total
    }

    popularJobTypes.push({
      _id: type._id,
      name: type.name,
      jobCount: jobCount.total,
      applicationCount: applicationCount
    })
  }

  popularJobTypes.sort((a, b) => b.applicationCount - a.applicationCount)

  return {
    success: true,
    data: {
      overview: {
        totalStudents: studentsCount.total,
        totalEmployers: employersCount.total,
        totalJobs: jobsCount.total,
        totalApplications: applicationsCount.total
      },
      jobStats: {
        active: activeJobs.total,
        closed: closedJobs.total,
        urgent: urgentJobs.total
      },
      applicationStats: {
        pending: pendingApps.total,
        accepted: acceptedApps.total,
        rejected: rejectedApps.total
      },
      workHoursStats: {
        currentMonthHours: totalHours,
        currentMonthSalary: 0,
        totalHours: totalHours,
        totalSalary: 0
      },
      popularJobTypes: popularJobTypes.slice(0, 5),
      recentActivities: []
    }
  }
}

function formatDate(date) {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hour = String(d.getHours()).padStart(2, '0')
  const minute = String(d.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}`
}
