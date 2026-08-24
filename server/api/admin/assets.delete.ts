import { getDb } from '~~/server/db/sqlite'

// DELETE /api/admin/assets?id= —— 删除站点资产
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const q = getQuery(event)
  const id = Number(q.id)
  if (!id) throw createError({ statusCode: 400, statusMessage: 'missing id' })
  const row = db.prepare('SELECT id FROM site_assets WHERE id = ?').get(id) as any
  if (!row) throw createError({ statusCode: 404, statusMessage: 'asset not found' })
  db.prepare('DELETE FROM site_assets WHERE id = ?').run(id)
  return { ok: true }
})
