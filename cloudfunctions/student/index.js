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
    const studentResult = await db.collection('students')
      .where({
        openid: wxContext.OPENID
      })
      .get()

    if (studentResult.data.length === 0 && action !== 'bindStudent') {
      return {
        success: false,
        message: '请先绑定学号'
      }
    }

    const student = studentResult.data.length > 0 ? studentResult.data[0] : null

    switch (action) {
      case 'getStats':
        return await getStats(student)
      case 'bindStudent':
        return await bindStudent(wxContext.OPENID, params)
      case 'getResume':
        return await getResume(student)
      case 'saveResume':
        return await saveResume(student, params.resume)
      case 'checkApplication':
        return await checkApplication(student, params.jobId)
      case 'applyJob':
        return await applyJob(student, params.jobId)
      case 'getMyApplications':
        return await getMyApplications(student, params.status)
      case 'getActiveJob':
        return await getActiveJob(student)
      case 'getSignInHistory':
        return await getSignInHistory(student)
      case 'signIn':
        return await signIn(student, params.applicationId)
      case 'signOut':
        return await signOut(params.signInId)
      case 'getSalarySummary':
        return await getSalarySummary(student)
      case 'getSalaryRecords':
        return await getSalaryRecords(student, params.month)
      default:
        return {
          success: false,
          message: '无效的操作'
        }
    }
  } catch (err) {
    console.error('学生端云函数执行失败:', err)
    return {
      success: false,
      message: '操作失败，请稍后重试',
      error: err
    }
  }
}

async function getStats(student) {
  if (!student) {
    return {
      success: true,
      data: {
        pendingApplications: 0,
        activeJobs: 0,
        totalHours: 0
      }
    }
  }

  const pendingCount = await db.collection('applications')
    .where({
      studentId: student.studentId,
      status: 'pending'
    })
    .count()

  const acceptedCount = await db.collection('applications')
    .where({
      studentId: student.studentId,
      status: 'accepted',
      isWorking: true
    })
    .count()

  const hoursResult = await db.collection('sign_in_records')
    .where({
      studentId: student.studentId,
      status: 'confirmed'
    })
    .get()

  const totalHours = hoursResult.data.reduce((sum, item) => sum + (item.workHours || 0), 0)

  return {
    success: true,
    data: {
      pendingApplications: pendingCount.total,
      activeJobs: acceptedCount.total,
      totalHours: totalHours
    }
  }
}

async function bindStudent(openid, params) {
  const { studentId, name, departmentId, departmentName, majorId, majorName, grade, phone, email, skills, experience, introduction } = params

  const existingResult = await db.collection('students')
    .where({
      studentId: studentId
    })
    .get()

  if (existingResult.data.length > 0) {
    const existing = existingResult.data[0]
    if (existing.openid && existing.openid !== openid) {
      return {
        success: false,
        message: '该学号已被绑定'
      }
    }

    await db.collection('students').doc(existing._id).update({
      data: {
        name,
        departmentId,
        departmentName,
        majorId,
        majorName,
        grade,
        phone,
        email,
        skills,
        experience,
        introduction,
        openid,
        updateTime: db.serverDate()
      }
    })

    const updatedResult = await db.collection('students').doc(existing._id).get()
    return {
      success: true,
      data: updatedResult.data[0]
    }
  }

  const addResult = await db.collection('students').add({
    data: {
      studentId,
      name,
      departmentId,
      departmentName,
      majorId,
      majorName,
      grade,
      phone,
      email,
      skills,
      experience,
      introduction,
      openid,
      status: 'pending',
      createTime: db.serverDate(),
      updateTime: db.serverDate()
    }
  })

  const newResult = await db.collection('students').doc(addResult._id).get()
  return {
    success: true,
    data: newResult.data[0]
  }
}

async function getResume(student) {
  if (!student) {
    return {
      success: true,
      data: null
    }
  }

  return {
    success: true,
    data: {
      name: student.name,
      studentId: student.studentId,
      departmentName: student.departmentName,
      majorName: student.majorName,
      grade: student.grade,
      phone: student.phone,
      email: student.email,
      gender: student.gender,
      birthday: student.birthday,
      politicalStatus: student.politicalStatus,
      address: student.address,
      skills: student.skills,
      experience: student.experience,
      introduction: student.introduction
    }
  }
}

async function saveResume(student, resume) {
  if (!student) {
    return {
      success: false,
      message: '请先绑定学号'
    }
  }

  await db.collection('students').doc(student._id).update({
    data: {
      gender: resume.gender,
      birthday: resume.birthday,
      politicalStatus: resume.politicalStatus,
      address: resume.address,
      skills: resume.skills,
      experience: resume.experience,
      introduction: resume.introduction,
      phone: resume.phone || student.phone,
      email: resume.email || student.email,
      updateTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '保存成功'
  }
}

async function checkApplication(student, jobId) {
  if (!student) {
    return {
      success: true,
      data: { hasApplied: false }
    }
  }

  const result = await db.collection('applications')
    .where({
      studentId: student.studentId,
      jobId: jobId
    })
    .get()

  return {
    success: true,
    data: {
      hasApplied: result.data.length > 0
    }
  }
}

async function applyJob(student, jobId) {
  if (!student) {
    return {
      success: false,
      message: '请先绑定学号'
    }
  }

  const existingResult = await db.collection('applications')
    .where({
      studentId: student.studentId,
      jobId: jobId
    })
    .get()

  if (existingResult.data.length > 0) {
    return {
      success: false,
      message: '您已申请过该岗位'
    }
  }

  const jobResult = await db.collection('jobs').doc(jobId).get()
  if (!jobResult.data) {
    return {
      success: false,
      message: '岗位不存在'
    }
  }

  const job = jobResult.data

  if (job.status !== 'active') {
    return {
      success: false,
      message: '该岗位已下架'
    }
  }

  if (job.hiredCount >= job.totalCount) {
    return {
      success: false,
      message: '该岗位已招满'
    }
  }

  await db.collection('applications').add({
    data: {
      studentId: student.studentId,
      studentName: student.name,
      studentPhone: student.phone,
      studentAvatar: student.avatarUrl,
      departmentName: student.departmentName,
      majorName: student.majorName,
      grade: student.grade,
      jobId: jobId,
      jobTitle: job.title,
      employerId: job.employerId,
      employerName: job.employerName,
      location: job.location,
      salary: job.salary,
      status: 'pending',
      isWorking: false,
      createTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '申请成功'
  }
}

async function getMyApplications(student, status) {
  if (!student) {
    return {
      success: true,
      data: []
    }
  }

  let query = {
    studentId: student.studentId
  }

  if (status && status !== 'all') {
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

async function getActiveJob(student) {
  if (!student) {
    return {
      success: true,
      data: null,
      isSignedIn: false
    }
  }

  const result = await db.collection('applications')
    .where({
      studentId: student.studentId,
      status: 'accepted',
      isWorking: true
    })
    .get()

  if (result.data.length === 0) {
    return {
      success: true,
      data: null,
      isSignedIn: false
    }
  }

  const application = result.data[0]

  const today = new Date()
  const todayStr = formatDateOnly(today)

  const signInResult = await db.collection('sign_in_records')
    .where({
      studentId: student.studentId,
      applicationId: application._id,
      date: todayStr
    })
    .get()

  const todaySignIn = signInResult.data.length > 0 ? signInResult.data[0] : null
  const isSignedIn = todaySignIn && !todaySignIn.signOutTime ? true : false

  return {
    success: true,
    data: {
      jobTitle: application.jobTitle,
      employerName: application.employerName,
      location: application.location,
      applicationId: application._id
    },
    isSignedIn,
    todaySignIn: todaySignIn ? {
      ...todaySignIn,
      signInTime: formatTime(todaySignIn.signInTime),
      signOutTime: todaySignIn.signOutTime ? formatTime(todaySignIn.signOutTime) : null
    } : null
  }
}

async function getSignInHistory(student) {
  if (!student) {
    return {
      success: true,
      data: []
    }
  }

  const result = await db.collection('sign_in_records')
    .where({
      studentId: student.studentId
    })
    .orderBy('date', 'desc')
    .limit(50)
    .get()

  return {
    success: true,
    data: result.data.map(item => ({
      ...item,
      signInTime: item.signInTime ? formatTime(item.signInTime) : null,
      signOutTime: item.signOutTime ? formatTime(item.signOutTime) : null
    }))
  }
}

async function signIn(student, applicationId) {
  if (!student) {
    return {
      success: false,
      message: '请先绑定学号'
    }
  }

  const today = new Date()
  const todayStr = formatDateOnly(today)

  const existingResult = await db.collection('sign_in_records')
    .where({
      studentId: student.studentId,
      applicationId: applicationId,
      date: todayStr
    })
    .get()

  if (existingResult.data.length > 0 && existingResult.data[0].signOutTime) {
    return {
      success: false,
      message: '今日已完成签到签退'
    }
  }

  if (existingResult.data.length > 0 && !existingResult.data[0].signOutTime) {
    return {
      success: false,
      message: '今日已签到，请先签退'
    }
  }

  const jobResult = await db.collection('jobs')
    .where({
      'applications._id': applicationId
    })
    .get()

  let salary = 0
  let jobTitle = ''
  let employerName = ''

  if (jobResult.data.length > 0) {
    salary = jobResult.data[0].salary
    jobTitle = jobResult.data[0].title
    employerName = jobResult.data[0].employerName
  }

  await db.collection('sign_in_records').add({
    data: {
      studentId: student.studentId,
      studentName: student.name,
      applicationId: applicationId,
      jobTitle: jobTitle,
      employerName: employerName,
      date: todayStr,
      signInTime: db.serverDate(),
      signOutTime: null,
      workHours: 0,
      salary: salary,
      status: 'pending',
      createTime: db.serverDate()
    }
  })

  return {
    success: true,
    message: '签到成功'
  }
}

async function signOut(signInId) {
  const signInResult = await db.collection('sign_in_records').doc(signInId).get()

  if (!signInResult.data) {
    return {
      success: false,
      message: '签到记录不存在'
    }
  }

  const signIn = signInResult.data

  if (signIn.signOutTime) {
    return {
      success: false,
      message: '已签退'
    }
  }

  const signOutTime = new Date()
  const signInTime = signIn.signInTime
  const diffMs = signOutTime.getTime() - signInTime.getTime()
  const workHours = Math.round((diffMs / (1000 * 60 * 60)) * 10) / 10

  await db.collection('sign_in_records').doc(signInId).update({
    data: {
      signOutTime: db.serverDate(),
      workHours: workHours,
      hours: workHours
    }
  })

  return {
    success: true,
    message: '签退成功',
    data: {
      workHours: workHours,
      hours: workHours
    }
  }
}

async function getSalarySummary(student) {
  if (!student) {
    return {
      success: true,
      data: {
        totalSalary: 0,
        totalHours: 0,
        settledCount: 0
      }
    }
  }

  const settledResult = await db.collection('salary_records')
    .where({
      studentId: student.studentId,
      status: 'settled'
    })
    .get()

  let totalSalary = 0
  let totalHours = 0

  settledResult.data.forEach(item => {
    totalSalary += item.totalSalary || 0
    totalHours += item.totalHours || 0
  })

  return {
    success: true,
    data: {
      totalSalary: totalSalary,
      totalHours: totalHours,
      settledCount: settledResult.data.length
    }
  }
}

async function getSalaryRecords(student, month) {
  if (!student) {
    return {
      success: true,
      data: []
    }
  }

  let query = {
    studentId: student.studentId
  }

  if (month) {
    query.month = month
  }

  const result = await db.collection('salary_records')
    .where(query)
    .orderBy('createTime', 'desc')
    .get()

  return {
    success: true,
    data: result.data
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

function formatDateOnly(date) {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatTime(date) {
  if (!date) return ''
  const d = new Date(date)
  const hour = String(d.getHours()).padStart(2, '0')
  const minute = String(d.getMinutes()).padStart(2, '0')
  return `${hour}:${minute}`
}
