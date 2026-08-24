import { getDb } from '~~/server/db/sqlite'

// POST /api/admin/assets —— 新增站点资产（资质/合作伙伴）
// body: { type: 'qualification'|'partner', name, image, link, sort, status }
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  if (body.type !== 'qualification' && body.type !== 'partner') {
    throw createError({ statusCode: 400, statusMessage: 'invalid type' })
  }
  if (!body.image?.trim()) {
    throw createError({ statusCode: 400, statusMessage: '请上传图片' })
  }
  db.prepare(
    `INSERT INTO site_assets (type, name, image, link, sort, status) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(body.type, body.name ?? '', body.image.trim(), body.link ?? '', body.sort ?? 0, body.status ?? 1)
  return { ok: true }
})
