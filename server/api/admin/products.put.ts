import { getDb } from '~~/server/db/sqlite'
import { writeProductMarkdown, deleteProductMarkdown } from '~~/server/utils/content'
import { buildProductMarkdown } from '~~/server/utils/md'

// PUT /api/admin/products —— 编辑产品（按 slug 或 id）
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
  const md = buildProductMarkdown(
    {
      title: body.name,
      slug,
      category: category?.name ?? '',
      categoryId: body.category_id ?? existing.category_id,
      spec: body.spec ?? '',
      priceRange: body.price_range ?? '',
      images: body.images ?? JSON.parse(existing.images || '[]'),
      status: body.status ?? existing.status,
      sort: body.sort ?? existing.sort
    },
    body.content ?? ''
  )
  db.prepare(
    `UPDATE products SET category_id=?, name=?, spec=?, price_range=?, images=?, content_md=?, status=?, sort=?
     WHERE id=?`
  ).run(
    body.category_id ?? existing.category_id,
    body.name,
    body.spec ?? '',
    body.price_range ?? '',
    images,
    md,
    body.status ?? existing.status,
    body.sort ?? existing.sort,
    body.id
  )
  writeProductMarkdown(slug, md)
  return { ok: true, slug }
})
