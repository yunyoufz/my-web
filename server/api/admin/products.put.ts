import { getDb } from '~~/server/db/sqlite'
import { cleanRichText } from '~~/server/utils/sanitize'

// PUT /api/admin/products —— 编辑产品（按 id）；支持部分字段更新（featured 单独切换）
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(body.id) as any
  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'product not found' })
  }
  const slug = existing.slug
  const category = db.prepare('SELECT name FROM categories WHERE id = ?').get(body.category_id) as any
  const images = JSON.stringify(body.images ?? JSON.parse(existing.images || '[]'))
  const contentHtml = cleanRichText(body.content ?? '')
  db.prepare(
    `UPDATE products SET category_id=?, name=?, spec=?, price_range=?, images=?, content_html=?, status=?, sort=?, featured=?
     WHERE id=?`
  ).run(
    body.category_id ?? existing.category_id,
    body.name ?? existing.name,
    body.spec ?? '',
    body.price_range ?? '',
    images,
    contentHtml,
    body.status ?? existing.status,
    body.sort ?? existing.sort,
    body.featured !== undefined ? (body.featured ? 1 : 0) : Number(existing.featured ?? 0),
    body.id
  )
  return { ok: true, slug }
})
