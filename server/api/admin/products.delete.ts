import { getDb } from '~~/server/db/sqlite'
import { collectUploadPaths, deleteUploadFiles } from '~~/server/utils/uploads-cleanup'

// DELETE /api/admin/products?id=xxx
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const id = Number(getQuery(event).id)
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as any
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'product not found' })

  // 收集其它产品仍在引用的 uploads 路径，避免误删被共用的图片
  const used = new Set<string>()
  const others = db.prepare('SELECT id, images, content_html FROM products').all() as any[]
  for (const r of others) {
    if (r.id === id) continue
    JSON.parse(r.images || '[]').forEach((p: string) => used.add(p))
    collectUploadPaths(r.content_html || '').forEach((p) => used.add(p))
  }

  // 仅删除本产品独占引用的文件
  const toDelete = new Set<string>()
  JSON.parse(existing.images || '[]').forEach((p: string) => {
    if (!used.has(p)) toDelete.add(p)
  })
  collectUploadPaths(existing.content_html || '').forEach((p) => toDelete.add(p))

  deleteUploadFiles(Array.from(toDelete))

  db.prepare('DELETE FROM products WHERE id = ?').run(id)
  return { ok: true }
})
