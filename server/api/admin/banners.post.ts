import { getDb } from '~~/server/db/sqlite'

// POST /api/admin/banners —— 新增/编辑轮播（有 id 则更新）
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  if (body.id) {
    db.prepare('UPDATE banners SET image=?, title=?, link=?, sort=?, status=? WHERE id=?').run(
      body.image,
      body.title ?? '',
      body.link ?? '',
      body.sort ?? 0,
      body.status ?? 1,
      body.id
    )
    return { ok: true }
  }
  const info = db
    .prepare('INSERT INTO banners (image, title, link, sort, status) VALUES (?, ?, ?, ?, ?)')
    .run(body.image, body.title ?? '', body.link ?? '', body.sort ?? 0, body.status ?? 1)
  return { id: info.lastInsertRowid }
})
