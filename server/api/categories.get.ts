import { getDb } from '~~/server/db/sqlite'

// GET /api/categories —— 公开分类（一级，扁平列表，构建期预渲染用）
// 与后台接口一致：返回全部分类，前端自行渲染。
export default defineEventHandler(async () => {
  const db = await getDb()
  const rows = db.prepare('SELECT * FROM categories ORDER BY sort ASC, id ASC').all()
  return rows
})
