import { getDb } from '~~/server/db/sqlite'

// PUT /api/admin/categories —— 编辑分类
// body: { id, name, sort?, parent_id? }
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  if (!body.id || !body.name?.trim()) {
    throw createError({ statusCode: 400, statusMessage: '缺少 id 或 分类名称' })
  }
  const exists = db.prepare('SELECT id FROM categories WHERE id = ?').get(body.id)
  if (!exists) {
    throw createError({ statusCode: 404, statusMessage: '分类不存在' })
  }
  db
    .prepare('UPDATE categories SET name = ?, sort = ?, parent_id = ? WHERE id = ?')
    .run(body.name.trim(), body.sort ?? 0, body.parent_id ?? 0, body.id)
  return { ok: true }
})
