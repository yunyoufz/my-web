import { getDb } from '~~/server/db/sqlite'

// GET /api/admin/banners
export default defineEventHandler(async () => {
  const db = await getDb()
  return db.prepare('SELECT * FROM banners ORDER BY sort').all()
})
