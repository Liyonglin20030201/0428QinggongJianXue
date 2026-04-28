const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { userType, studentId, employerId, adminAccount, password } = event

  try {
    let collection
    let query = {}

    switch (userType) {
      case 'student':
        collection = db.collection('students')
        query = {
          studentId: studentId,
          password: password
        }
        break
      case 'employer':
        collection = db.collection('employers')
        query = {
          employerId: employerId,
          password: password
        }
        break
      case 'admin':
        collection = db.collection('admins')
        query = {
          account: adminAccount,
          password: password
        }
        break
      default:
        return {
          success: false,
          message: '无效的用户类型'
        }
    }

    const userResult = await collection.where(query).get()

    if (userResult.data.length === 0) {
      return {
        success: false,
        message: '账号或密码错误'
      }
    }

    const user = userResult.data[0]

    if (userType === 'student' && user.status !== 'approved') {
      return {
        success: false,
        message: '您的账户尚未通过审核，请联系管理员'
      }
    }
    if (userType === 'employer' && user.status !== 'approved') {
      return {
        success: false,
        message: '您的账户尚未通过审核，请联系管理员'
      }
    }

    const userInfo = {
      ...user,
      password: undefined
    }

    await collection.doc(user._id).update({
      data: {
        lastLoginTime: db.serverDate(),
        openid: wxContext.OPENID
      }
    })

    return {
      success: true,
      userInfo: userInfo,
      openid: wxContext.OPENID
    }

  } catch (err) {
    console.error('登录失败:', err)
    return {
      success: false,
      message: '登录失败，请稍后重试',
      error: err
    }
  }
}
