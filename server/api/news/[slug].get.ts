import { getDb } from '~~/server/db/sqlite'
import { cleanRichText } from '~~/server/utils/sanitize'

// GET /api/news/:slug —— 公开新闻详情（HTML 正文）
export default defineEventHandler(async (e) => {
  const slug = (e.context.params as any)?.slug
  const db = await getDb()
  const row = db
    .prepare(`SELECT * FROM news WHERE slug = ? AND status = 1`)
    .get(slug) as any

  if (!row) throw createError({ statusCode: 404, statusMessage: 'news not found' })

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    cover: row.cover || '',
    summary: row.summary || '',
    createdAt: row.created_at,
    body: cleanRichText(row.content_html || '')
  }
})
