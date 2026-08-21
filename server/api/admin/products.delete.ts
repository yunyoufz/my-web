import { getDb } from '~~/server/db/sqlite'
import { deleteProductMarkdown } from '~~/server/utils/content'

// DELETE /api/admin/products?id=xxx
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const id = getQuery(event).id as string
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as any
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'product not found' })
  }
  db.prepare('DELETE FROM products WHERE id = ?').run(id)
  deleteProductMarkdown(existing.slug)
  return { ok: true }
})
