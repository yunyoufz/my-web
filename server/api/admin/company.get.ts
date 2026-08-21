import { getDb } from '~~/server/db/sqlite'

// GET /api/admin/company
export default defineEventHandler(async () => {
  const db = await getDb()
  const row = db.prepare('SELECT * FROM company_info ORDER BY id DESC LIMIT 1').get()
  return row ?? {}
})
