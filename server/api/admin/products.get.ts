import { getDb } from '~~/server/db/sqlite'

// GET /api/admin/products  —— 产品列表（含分类名）
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       ORDER BY p.sort ASC, p.id DESC`
    )
    .all()
  return rows.map((p: any) => ({
    ...p,
    // 后台编辑回显直接返回存储的 HTML（保存时已清洗，居中/字色/底色等样式完整保留）
    content_html: p.content_html || ''
  }))
})
