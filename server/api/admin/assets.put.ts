import { getDb } from '~~/server/db/sqlite'

// PUT /api/admin/assets —— 编辑站点资产
// body: { id, name, image, link, sort, status }
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  if (!body.id) throw createError({ statusCode: 400, statusMessage: 'missing id' })
  const row = db.prepare('SELECT * FROM site_assets WHERE id = ?').get(body.id) as any
  if (!row) throw createError({ statusCode: 404, statusMessage: 'asset not found' })
  db.prepare(
    `UPDATE site_assets SET name=?, image=?, link=?, sort=?, status=? WHERE id=?`
  ).run(
    body.name ?? row.name,
    body.image ?? row.image,
    body.link ?? row.link,
    body.sort ?? row.sort,
    body.status ?? row.status,
    body.id
  )
  return { ok: true }
})
