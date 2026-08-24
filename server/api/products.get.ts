import { getDb } from '~~/server/db/sqlite'

// GET /api/products —— 公开产品列表（DB 驱动，构建期预渲染用）
// 支持 ?categoryId= 过滤（单个或逗号多个，含其子分类）
export default defineEventHandler(async (e) => {
  const db = await getDb()
  const q = getQuery(e)
  let rows = db
    .prepare(
      `SELECT p.*, c.name AS category
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.status = 1
       ORDER BY p.sort`
    )
    .all() as any[]

  if (q.categoryId) {
    const ids = String(q.categoryId)
      .split(',')
      .map((x) => Number(x.trim()))
      .filter((x) => !Number.isNaN(x))
    if (ids.length) rows = rows.filter((r) => ids.includes(Number(r.category_id)))
  }

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.name,
    name: r.name,
    category: r.category || '',
    categoryId: Number(r.category_id),
    spec: r.spec,
    priceRange: r.price_range,
    images: JSON.parse(r.images || '[]'),
    status: Number(r.status ?? 1),
    featured: Number(r.featured ?? 0),
    sort: Number(r.sort ?? 0)
  }))
})
