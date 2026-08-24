import { getDb } from '~~/server/db/sqlite'

// GET /api/news —— 公开新闻列表（status=1，按发布时间倒序）
// 支持 ?limit=
export default defineEventHandler(async (e) => {
  const db = await getDb()
  const q = getQuery(e)
  let sql = `SELECT id, slug, title, cover, summary, created_at
             FROM news WHERE status = 1 ORDER BY created_at DESC, id DESC`
  const params: any[] = []
  if (q.limit && Number(q.limit) > 0) {
    sql += ' LIMIT ?'
    params.push(Number(q.limit))
  }
  const rows = db.prepare(sql).all(...params) as any[]
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    cover: r.cover || '',
    summary: r.summary || '',
    createdAt: r.created_at
  }))
})
