import { getDb } from '~~/server/db/sqlite'
import { collectUploadPaths, deleteUploadFiles } from '~~/server/utils/uploads-cleanup'

// DELETE /api/admin/news?id=xxx
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const id = Number(getQuery(event).id)
  const existing = db.prepare('SELECT * FROM news WHERE id = ?').get(id) as any
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'news not found' })

  // 其它新闻仍在引用的路径（封面单独处理）
  const used = new Set<string>()
  const all = db.prepare('SELECT id, content_html FROM news').all() as any[]
  for (const r of all) {
    if (r.id === id) continue
    collectUploadPaths(r.content_html || '').forEach((p) => used.add(p))
  }

  const toDelete = new Set<string>()
  if (existing.cover) toDelete.add(existing.cover)
  collectUploadPaths(existing.content_html || '').forEach((p) => toDelete.add(p))
  used.forEach((p) => toDelete.delete(p))

  deleteUploadFiles(Array.from(toDelete))

  db.prepare('DELETE FROM news WHERE id = ?').run(id)
  return { ok: true }
})
