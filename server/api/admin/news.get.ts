import { getDb } from '~~/server/db/sqlite'

// GET /api/admin/news —— 后台新闻列表（含下架）
export default defineEventHandler(async () => {
  const db = await getDb()
  return db
    .prepare(`SELECT id, title, slug, cover, summary, status, sort, created_at
              FROM news ORDER BY created_at DESC, id DESC`)
    .all()
})
