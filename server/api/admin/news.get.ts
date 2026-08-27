import { getDb } from '~~/server/db/sqlite'

// GET /api/admin/news —— 后台新闻列表（含下架）
export default defineEventHandler(async () => {
  const db = await getDb()
  const rows = db
    .prepare(`SELECT id, title, slug, cover, summary, status, sort, created_at, content_html
              FROM news ORDER BY created_at DESC, id DESC`)
    .all()
  return rows.map((n: any) => ({
    ...n,
    content_html: n.content_html || ''
  }))
})
