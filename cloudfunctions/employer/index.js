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
    const employerResult = await db.collection('employers')
      .where({
        openid: wxContext.OPENID
      })
      .get()

    if (employerResult.data.length === 0) {
      return {
        success: false,
        message: '请先登录'
      }
    }

    const employer = employerResult.data[0]

    switch (action) {
      case 'getStats':
        return await getStats(employer)
      case 'getRecentApplications':
        return await getRecentApplications(employer, params.limit)
      case 'getMyJobs':
        return await getMyJobs(employer, params.status)
      case 'publishJob':
        return await publishJob(employer, params.jobData)
      case 'updateJob':
        return await updateJob(employer, params.jobId, params.jobData)
      case 'closeJob':
        return await closeJob(employer, params.jobId)
      case 'republishJob':
        return await republishJob(employer, params.jobId)
      case 'getApplications':
        return await getApplications(employer, params.jobId, params.status)
      case 'acceptApplication':
        return await acceptApplication(employer, params.applicationId)
      case 'rejectApplication':
        return await rejectApplication(employer, params.applicationId, params.rejectReason)
      case 'getWorkHours':
        return await getWorkHours(employer, params.status)
      case 'confirmWorkHours':
        return await confirmWorkHours(employer, params.jobId, params.studentId, params.remark)
      case 'submitSettlement':
        return await submitSettlement(employer)
      default:
        return {
          success: false,
          message: '无效的操作'
        }
    }
  } catch (err) {
    console.error('用工单位端云函数执行失败:', err)
    return {
      success: false,
      message: '操作失败，请稍后重试',
      error: err
    }
  }
}

async function getStats(employer) {
  const activeCount = await db.collection('jobs')
    .where({
      employerId: employer.employerId,
      status: 'active'
    })
    .count()

  const pendingCount = await db.collection('applications')
    .where({
      employerId: employer.employerId,
      status: 'pending'
    })
    .count()

  const workingCount = await db.collection('applications')
    .where({
      employerId: employer.employerId,
      status: 'accepted',
      isWorking: true
    })
    .count()

  return {
    success: true,
    data: {
      activeJobs: activeCount.total,
      pendingApplications: pendingCount.total,
      totalWorkers: workingCount.total
    }
  }
}

async function getRecentApplications(employer, limit) {
  const result = await db.collection('applications')
    .where({
      employerId: employer.employerId,
      status: 'pending'
    })
    .orderBy('createTime', 'desc')
    .limit(limit || 5)
    .get()

  return {
    success: true,
    data: result.data.map(item => ({
      ...item,
      createTime: formatDate(item.createTime)
    }))
  }
}

async function getMyJobs(employer, status) {
  let query = {
    employerId: employer.employerId
  }

  if (status) {
    query.status = status
  }

  const result = await db.collection('jobs')
    .where(query)
    .orderBy('createTime', 'desc')
    .get()

  return {
    success: true,
    data: result.data.map(item => ({
      ...item,
      createTime: formatDate(item.createTime)
    }))
  }
}

async function publishJob(employer, jobData) {
  const addResult = await db.collection('jobs').add({
    data: {
      ...jobData,
      employerId: employer.employerId,
      employerName: employer.name,
      status: 'active',
      hiredCount: 0,
      createTime: db.serverDate(),
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    data: {
      _id: addResult._id
    }
  }
}

async function updateJob(employer, jobId, jobData) {
  const jobResult = await db.collection('jobs').doc(jobId).get()

  if (!jobResult.data) {
    return {
      success: false,
      message: '岗位不存在'
    }
  }

  if (jobResult.data.employerId !== employer.employerId) {
    return {
      success: false,
      message: '无权操作该岗位'
    }
  }

  await db.collection('jobs').doc(jobId).update({
    data: {
      ...jobData,
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '更新成功'
  }
}

async function closeJob(employer, jobId) {
  const jobResult = await db.collection('jobs').doc(jobId).get()

  if (!jobResult.data) {
    return {
      success: false,
      message: '岗位不存在'
    }
  }

  if (jobResult.data.employerId !== employer.employerId) {
    return {
      success: false,
      message: '无权操作该岗位'
    }
  }

  await db.collection('jobs').doc(jobId).update({
    data: {
      status: 'closed',
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '已下架'
  }
}

async function republishJob(employer, jobId) {
  const jobResult = await db.collection('jobs').doc(jobId).get()

  if (!jobResult.data) {
    return {
      success: false,
      message: '岗位不存在'
    }
  }

  if (jobResult.data.employerId !== employer.employerId) {
    return {
      success: false,
      message: '无权操作该岗位'
    }
  }

  await db.collection('jobs').doc(jobId).update({
    data: {
      status: 'active',
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '已重新发布'
  }
}

async function getApplications(employer, jobId, status) {
  let query = {
    employerId: employer.employerId
  }

  if (jobId) {
    query.jobId = jobId
  }

  if (status) {
    query.status = status
  }

  const result = await db.collection('applications')
    .where(query)
    .orderBy('createTime', 'desc')
    .get()

  return {
    success: true,
    data: result.data.map(item => ({
      ...item,
      createTime: formatDate(item.createTime)
    }))
  }
}

async function acceptApplication(employer, applicationId) {
  const applicationResult = await db.collection('applications').doc(applicationId).get()

  if (!applicationResult.data) {
    return {
      success: false,
      message: '申请记录不存在'
    }
  }

  const application = applicationResult.data

  if (application.employerId !== employer.employerId) {
    return {
      success: false,
      message: '无权操作该申请'
    }
  }

  if (application.status !== 'pending') {
    return {
      success: false,
      message: '该申请已处理'
    }
  }

  const jobResult = await db.collection('jobs').doc(application.jobId).get()

  if (!jobResult.data) {
    return {
      success: false,
      message: '岗位不存在'
    }
  }

  const job = jobResult.data

  if (job.hiredCount >= job.totalCount) {
    return {
      success: false,
      message: '该岗位已招满'
    }
  }

  await db.collection('applications').doc(applicationId).update({
    data: {
      status: 'accepted',
      isWorking: true,
      acceptTime: db.serverDate()
    }
  })

  await db.collection('jobs').doc(application.jobId).update({
    data: {
      hiredCount: _.inc(1)
    }
  })

  return {
    success: true,
    message: '已录用'
  }
}

async function rejectApplication(employer, applicationId, rejectReason) {
  const applicationResult = await db.collection('applications').doc(applicationId).get()

  if (!applicationResult.data) {
    return {
      success: false,
      message: '申请记录不存在'
    }
  }

  const application = applicationResult.data

  if (application.employerId !== employer.employerId) {
    return {
      success: false,
      message: '无权操作该申请'
    }
  }

  if (application.status !== 'pending') {
    return {
      success: false,
      message: '该申请已处理'
    }
  }

  await db.collection('applications').doc(applicationId).update({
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

async function getWorkHours(employer, status) {
  const jobsResult = await db.collection('jobs')
    .where({
      employerId: employer.employerId
    })
    .get()

  const jobIds = jobsResult.data.map(j => j._id)

  if (jobIds.length === 0) {
    return {
      success: true,
      data: {
        groups: [],
        confirmedCount: 0,
        confirmedTotalHours: 0,
        confirmedTotalSalary: 0
      }
    }
  }

  const applicationsResult = await db.collection('applications')
    .where({
      jobId: _.in(jobIds),
      status: 'accepted',
      isWorking: true
    })
    .get()

  const studentIds = applicationsResult.data.map(a => a.studentId)

  if (studentIds.length === 0) {
    return {
      success: true,
      data: {
        groups: [],
        confirmedCount: 0,
        confirmedTotalHours: 0,
        confirmedTotalSalary: 0
      }
    }
  }

  const now = new Date()
  const currentMonth = `${now.getFullYear()}年${now.getMonth() + 1}月`

  let signInQuery = {
    studentId: _.in(studentIds),
    date: _.gte(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`)
  }

  if (status) {
    signInQuery.status = status
  }

  const signInResult = await db.collection('sign_in_records')
    .where(signInQuery)
    .get()

  const groupsMap = new Map()
  let confirmedCount = 0
  let confirmedTotalHours = 0
  let confirmedTotalSalary = 0

  signInResult.data.forEach(record => {
    const application = applicationsResult.data.find(a => a.studentId === record.studentId)
    if (!application) return

    const job = jobsResult.data.find(j => j._id === application.jobId)
    if (!job) return

    if (!groupsMap.has(job._id)) {
      groupsMap.set(job._id, {
        jobId: job._id,
        jobTitle: job.title,
        salary: job.salary,
        studentCount: 0,
        students: []
      })
    }

    const group = groupsMap.get(job._id)

    let student = group.students.find(s => s.studentId === record.studentId)
    if (!student) {
      student = {
        studentId: record.studentId,
        studentName: record.studentName || application.studentName,
        status: status || 'pending',
        totalHours: 0,
        totalSalary: 0,
        days: []
      }
      group.students.push(student)
      group.studentCount++
    }

    student.totalHours += record.workHours || 0
    student.totalSalary += (record.workHours || 0) * (job.salary || 0)
    student.days.push({
      date: record.date,
      signInTime: record.signInTime,
      signOutTime: record.signOutTime,
      hours: record.workHours || 0
    })

    if (record.status === 'confirmed') {
      confirmedCount++
      confirmedTotalHours += record.workHours || 0
      confirmedTotalSalary += (record.workHours || 0) * (job.salary || 0)
    }
  })

  return {
    success: true,
    data: {
      groups: Array.from(groupsMap.values()),
      confirmedCount,
      confirmedTotalHours,
      confirmedTotalSalary
    }
  }
}

async function confirmWorkHours(employer, jobId, studentId, remark) {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  const result = await db.collection('sign_in_records')
    .where({
      studentId: studentId,
      status: 'pending',
      createTime: _.gte(monthStart)
    })
    .get()

  for (const record of result.data) {
    await db.collection('sign_in_records').doc(record._id).update({
      data: {
        status: 'confirmed',
        remark: remark || '',
        confirmTime: db.serverDate()
      }
    })
  }

  return {
    success: true,
    message: '已确认'
  }
}

async function submitSettlement(employer) {
  const now = new Date()
  const currentMonth = `${now.getFullYear()}年${now.getMonth() + 1}月`

  const jobsResult = await db.collection('jobs')
    .where({
      employerId: employer.employerId
    })
    .get()

  const jobIds = jobsResult.data.map(j => j._id)

  if (jobIds.length === 0) {
    return {
      success: false,
      message: '暂无工时数据'
    }
  }

  const applicationsResult = await db.collection('applications')
    .where({
      jobId: _.in(jobIds),
      status: 'accepted',
      isWorking: true
    })
    .get()

  const studentIds = applicationsResult.data.map(a => a.studentId)

  if (studentIds.length === 0) {
    return {
      success: false,
      message: '暂无工时数据'
    }
  }

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  const signInResult = await db.collection('sign_in_records')
    .where({
      studentId: _.in(studentIds),
      status: 'confirmed',
      createTime: _.gte(monthStart),
      isSettled: _.neq(true)
    })
    .get()

  if (signInResult.data.length === 0) {
    return {
      success: false,
      message: '暂无待结算的工时'
    }
  }

  const salaryRecords = new Map()

  for (const record of signInResult.data) {
    const application = applicationsResult.data.find(a => a.studentId === record.studentId)
    if (!application) continue

    const job = jobsResult.data.find(j => j._id === application.jobId)
    if (!job) continue

    const key = `${record.studentId}_${job._id}`

    if (!salaryRecords.has(key)) {
      salaryRecords.set(key, {
        studentId: record.studentId,
        studentName: record.studentName || application.studentName,
        jobId: job._id,
        jobTitle: job.title,
        employerId: employer.employerId,
        employerName: employer.name,
        salary: job.salary,
        month: currentMonth,
        totalHours: 0,
        totalSalary: 0,
        workDays: [],
        status: 'settled',
        createTime: db.serverDate()
      })
    }

    const salaryRecord = salaryRecords.get(key)
    salaryRecord.totalHours += record.workHours || 0
    salaryRecord.totalSalary += (record.workHours || 0) * (job.salary || 0)
    salaryRecord.workDays.push({
      date: record.date,
      hours: record.workHours || 0,
      signInTime: record.signInTime,
      signOutTime: record.signOutTime
    })

    await db.collection('sign_in_records').doc(record._id).update({
      data: {
        isSettled: true,
        settleTime: db.serverDate()
      }
    })
  }

  for (const record of salaryRecords.values()) {
    await db.collection('salary_records').add({
      data: record
    })
  }

  return {
    success: true,
    message: '提交成功',
    count: salaryRecords.size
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
