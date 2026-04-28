const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const collections = [
      'students',
      'employers',
      'admins',
      'jobs',
      'applications',
      'sign_in_records',
      'salary_records',
      'departments',
      'job_types',
      'announcements'
    ]

    console.log('开始初始化数据库...')

    for (const collection of collections) {
      try {
        await db.createCollection(collection)
        console.log(`创建集合成功: ${collection}`)
      } catch (err) {
        if (err.errCode === -502003) {
          console.log(`集合已存在: ${collection}`)
        } else {
          console.error(`创建集合失败: ${collection}`, err)
        }
      }
    }

    console.log('开始初始化基础数据...')

    const existingDepts = await db.collection('departments').get()
    if (existingDepts.data.length === 0) {
      await db.collection('departments').add({
        data: {
          name: '计算机科学与技术学院',
          majors: [
            { _id: 'major_1', name: '计算机科学与技术' },
            { _id: 'major_2', name: '软件工程' },
            { _id: 'major_3', name: '网络工程' },
            { _id: 'major_4', name: '信息安全' }
          ],
          createTime: db.serverDate(),
          updateTime: db.serverDate()
        }
      })

      await db.collection('departments').add({
        data: {
          name: '经济管理学院',
          majors: [
            { _id: 'major_5', name: '经济学' },
            { _id: 'major_6', name: '工商管理' },
            { _id: 'major_7', name: '会计学' }
          ],
          createTime: db.serverDate(),
          updateTime: db.serverDate()
        }
      })

      await db.collection('departments').add({
        data: {
          name: '外国语学院',
          majors: [
            { _id: 'major_8', name: '英语' },
            { _id: 'major_9', name: '日语' }
          ],
          createTime: db.serverDate(),
          updateTime: db.serverDate()
        }
      })

      console.log('初始化院系数据成功')
    }

    const existingTypes = await db.collection('job_types').get()
    if (existingTypes.data.length === 0) {
      await db.collection('job_types').add({
        data: { name: '图书馆助理', createTime: db.serverDate(), updateTime: db.serverDate() }
      })
      await db.collection('job_types').add({
        data: { name: '实验室助理', createTime: db.serverDate(), updateTime: db.serverDate() }
      })
      await db.collection('job_types').add({
        data: { name: '校园保洁', createTime: db.serverDate(), updateTime: db.serverDate() }
      })
      await db.collection('job_types').add({
        data: { name: '行政助理', createTime: db.serverDate(), updateTime: db.serverDate() }
      })
      await db.collection('job_types').add({
        data: { name: '技术支持', createTime: db.serverDate(), updateTime: db.serverDate() }
      })
      await db.collection('job_types').add({
        data: { name: '文案编辑', createTime: db.serverDate(), updateTime: db.serverDate() }
      })
      await db.collection('job_types').add({
        data: { name: '活动策划', createTime: db.serverDate(), updateTime: db.serverDate() }
      })

      console.log('初始化岗位类型数据成功')
    }

    const existingAdmins = await db.collection('admins').get()
    if (existingAdmins.data.length === 0) {
      await db.collection('admins').add({
        data: {
          account: 'admin',
          password: '123456',
          name: '系统管理员',
          status: 'approved',
          createTime: db.serverDate(),
          updateTime: db.serverDate()
        }
      })

      console.log('初始化管理员账户成功，账号: admin, 密码: 123456')
    }

    console.log('数据库初始化完成！')

    return {
      success: true,
      message: '数据库初始化完成'
    }

  } catch (err) {
    console.error('数据库初始化失败:', err)
    return {
      success: false,
      message: '数据库初始化失败',
      error: err
    }
  }
}
