import { getDb } from '~~/server/db/sqlite'

// GET /api/banners —— 公开轮播（仅上架）
export default defineEventHandler(async () => {
  const db = await getDb()
  return db.prepare('SELECT * FROM banners WHERE status = 1 ORDER BY sort').all()
})
