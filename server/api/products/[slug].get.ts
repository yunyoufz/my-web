import { getDb } from '~~/server/db/sqlite'
import matter from 'gray-matter'
import { marked } from 'marked'

// GET /api/products/:slug —— 公开产品详情（DB 驱动）
// 解析 content_md 的 frontmatter，并把正文 markdown 转 html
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

  const { content, data } = matter(row.content_md || '')
  const body = cleanRichText(await marked.parse(content || ''))

  return {
    id: row.id,
    slug: row.slug,
    title: data.title || row.name,
    name: row.name,
    category: row.category || '',
    categoryId: Number(row.category_id),
    spec: data.spec || row.spec,
    priceRange: data.priceRange || row.price_range,
    images: JSON.parse(row.images || '[]'),
    body
  }
})
