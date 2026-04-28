const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, ...params } = event

  try {
    switch (action) {
      case 'getDepartments':
        return await getDepartments()
      case 'getJobTypes':
        return await getJobTypes()
      case 'getAnnouncements':
        return await getAnnouncements(params.limit)
      default:
        return {
          success: false,
          message: '无效的操作'
        }
    }
  } catch (err) {
    console.error('公共云函数执行失败:', err)
    return {
      success: false,
      message: '操作失败，请稍后重试',
      error: err
    }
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

async function getJobTypes() {
  const result = await db.collection('job_types')
    .orderBy('createTime', 'asc')
    .get()

  return {
    success: true,
    data: result.data
  }
}

async function getAnnouncements(limit) {
  const result = await db.collection('announcements')
    .where({
      status: 'published'
    })
    .orderBy('createTime', 'desc')
    .limit(limit || 10)
    .get()

  return {
    success: true,
    data: result.data.map(item => ({
      ...item,
      createTime: formatDate(item.createTime)
    }))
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
