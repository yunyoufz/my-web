import { getDb } from '~~/server/db/sqlite'
import { writeProductMarkdown } from '~~/server/utils/content'
import { buildProductMarkdown } from '~~/server/utils/md'

// POST /api/admin/products —— 新增产品
// body: { category_id, name, spec, price_range, images: string[], content: string(html), status, sort }
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  const slug = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const category = db.prepare('SELECT name FROM categories WHERE id = ?').get(body.category_id) as any
  const images = JSON.stringify(body.images ?? [])
  const md = buildProductMarkdown(
    {
      title: body.name,
      slug,
      category: category?.name ?? '',
      categoryId: body.category_id ?? 0,
      spec: body.spec ?? '',
      priceRange: body.price_range ?? '',
      images: body.images ?? [],
      status: body.status ?? 1,
      sort: body.sort ?? 0
    },
    body.content ?? ''
  )
  const info = db
    .prepare(
      `INSERT INTO products (category_id, name, slug, spec, price_range, images, content_md, status, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      body.category_id ?? null,
      body.name,
      slug,
      body.spec ?? '',
      body.price_range ?? '',
      images,
      md,
      body.status ?? 1,
      body.sort ?? 0
    )
  writeProductMarkdown(slug, md)
  return { id: info.lastInsertRowid, slug }
})
