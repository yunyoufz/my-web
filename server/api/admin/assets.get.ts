import { getDb } from '~~/server/db/sqlite'

// GET /api/admin/assets —— 后台站点资产列表（全部类型，含下架）
export default defineEventHandler(async () => {
  const db = await getDb()
  return db
    .prepare(`SELECT * FROM site_assets ORDER BY type, sort, id`)
    .all()
})
