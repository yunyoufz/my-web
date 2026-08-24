import { getDb } from '~~/server/db/sqlite'
import { htmlToMarkdown } from '~~/server/utils/md'

// POST /api/admin/news —— 新增新闻
// body: { title, summary, cover, content(html), status, sort }
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  if (!body.title?.trim()) {
    throw createError({ statusCode: 400, statusMessage: '标题不能为空' })
  }
  const slug = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const contentMd = htmlToMarkdown(body.content ?? '')
  db.prepare(
    `INSERT INTO news (title, slug, cover, summary, content_md, status, sort)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    body.title.trim(),
    slug,
    body.cover ?? '',
    body.summary ?? '',
    contentMd,
    body.status ?? 1,
    body.sort ?? 0
  )
  return { ok: true, slug }
})
