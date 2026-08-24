import { getDb } from '~~/server/db/sqlite'

// GET /api/assets?type=qualification|partner —— 公开站点资产（资质证书 / 合作伙伴）
export default defineEventHandler(async (e) => {
  const db = await getDb()
  const q = getQuery(e)
  const type = String(q.type || '')
  if (type !== 'qualification' && type !== 'partner') {
    throw createError({ statusCode: 400, statusMessage: 'invalid type' })
  }
  const rows = db
    .prepare(`SELECT id, type, name, image, link, sort FROM site_assets
              WHERE type = ? AND status = 1 ORDER BY sort, id`)
    .all(type) as any[]
  return rows
})
