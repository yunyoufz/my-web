import { getDb } from '~~/server/db/sqlite'
import { cleanRichText } from '~~/server/utils/sanitize'

// GET /api/products/:slug —— 公开产品详情（DB 驱动）
export default defineEventHandler(async (e) => {
  const slug = (e.context.params as any)?.slug
  const db = await getDb()
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.slug = ?`
    )
    .get(slug) as any

  if (!row) throw createError({ statusCode: 404, statusMessage: 'product not found' })

  const body = cleanRichText(row.content_html || '')

  return {
    id: row.id,
    slug: row.slug,
    title: row.name,
    name: row.name,
    category: row.category || '',
    categoryId: Number(row.category_id),
    spec: row.spec,
    priceRange: row.price_range,
    images: JSON.parse(row.images || '[]'),
    body
  }
})
