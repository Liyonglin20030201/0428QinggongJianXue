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
      case 'getJobList':
        return await getJobList(params)
      case 'getJobDetail':
        return await getJobDetail(params.jobId)
      default:
        return {
          success: false,
          message: '无效的操作'
        }
    }
  } catch (err) {
    console.error('岗位云函数执行失败:', err)
    return {
      success: false,
      message: '操作失败，请稍后重试',
      error: err
    }
  }
}

async function getJobList(params) {
  const { typeId, keyword, page, pageSize } = params
  const currentPage = page || 1
  const size = pageSize || 10

  let query = {
    status: 'active'
  }

  if (typeId) {
    query.typeId = typeId
  }

  if (keyword) {
    query.title = db.RegExp({
      regexp: keyword,
      options: 'i'
    })
  }

  const result = await db.collection('jobs')
    .where(query)
    .orderBy('createTime', 'desc')
    .skip((currentPage - 1) * size)
    .limit(size)
    .get()

  return {
    success: true,
    data: result.data.map(item => ({
      ...item,
      createTime: formatDate(item.createTime)
    }))
  }
}

async function getJobDetail(jobId) {
  const result = await db.collection('jobs').doc(jobId).get()

  if (!result.data) {
    return {
      success: false,
      message: '岗位不存在'
    }
  }

  return {
    success: true,
    data: {
      ...result.data,
      createTime: formatDate(result.data.createTime)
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
