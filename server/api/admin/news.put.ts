import { getDb } from '~~/server/db/sqlite'
import { cleanRichText } from '~~/server/utils/sanitize'

// PUT /api/admin/news —— 编辑新闻
// body: { id, title, summary, cover, content(html, 为空则保留原正文), status, sort }
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  if (!body.id) throw createError({ statusCode: 400, statusMessage: 'missing id' })
  const row = db.prepare('SELECT * FROM news WHERE id = ?').get(body.id) as any
  if (!row) throw createError({ statusCode: 404, statusMessage: 'news not found' })
  if (body.title !== undefined && !String(body.title).trim()) {
    throw createError({ statusCode: 400, statusMessage: '标题不能为空' })
  }
  const contentHtml = body.content?.trim() ? cleanRichText(body.content) : row.content_html
  db.prepare(
    `UPDATE news SET title=?, summary=?, cover=?, content_html=?, status=?, sort=? WHERE id=?`
  ).run(
    body.title ?? row.title,
    body.summary ?? row.summary,
    body.cover ?? row.cover,
    contentHtml,
    body.status ?? row.status,
    body.sort ?? row.sort,
    body.id
  )
  return { ok: true }
})
