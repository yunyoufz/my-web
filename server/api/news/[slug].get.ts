import { getDb } from '~~/server/db/sqlite'
import { marked } from 'marked'

// GET /api/news/:slug —— 公开新闻详情（markdown 转 html）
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
    body: cleanRichText(await marked.parse(row.content_md || ''))
  }
})
