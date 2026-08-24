import { getDb } from '~~/server/db/sqlite'

// DELETE /api/admin/news?id= —— 删除新闻
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const q = getQuery(event)
  const id = Number(q.id)
  if (!id) throw createError({ statusCode: 400, statusMessage: 'missing id' })
  const row = db.prepare('SELECT id FROM news WHERE id = ?').get(id) as any
  if (!row) throw createError({ statusCode: 404, statusMessage: 'news not found' })
  db.prepare('DELETE FROM news WHERE id = ?').run(id)
  return { ok: true }
})
