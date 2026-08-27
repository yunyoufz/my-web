import { getDb } from '~~/server/db/sqlite'
import { cleanRichText } from '~~/server/utils/sanitize'

// POST /api/admin/products —— 新增产品
// body: { category_id, name, spec, price_range, images: string[], content: string(html), status, sort }
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  const slug = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const category = db.prepare('SELECT name FROM categories WHERE id = ?').get(body.category_id) as any
  const images = JSON.stringify(body.images ?? [])
  const contentHtml = cleanRichText(body.content ?? '')
  const info = db
    .prepare(
      `INSERT INTO products (category_id, name, slug, spec, price_range, images, content_html, status, sort, featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      body.category_id ?? null,
      body.name,
      slug,
      body.spec ?? '',
      body.price_range ?? '',
      images,
      contentHtml,
      body.status ?? 1,
      body.sort ?? 0,
      body.featured ? 1 : 0
    )
  return { id: info.lastInsertRowid, slug }
})
