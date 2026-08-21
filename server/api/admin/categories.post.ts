import { getDb } from '~~/server/db/sqlite'

// POST /api/admin/categories —— 新增分类（一级，parent_id 默认 0 表示顶级）
// body: { name, sort?, parent_id? }
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  if (!body.name?.trim()) {
    throw createError({ statusCode: 400, statusMessage: '请输入分类名称' })
  }
  const info = db
    .prepare('INSERT INTO categories (parent_id, name, sort) VALUES (?, ?, ?)')
    .run(body.parent_id ?? 0, body.name.trim(), body.sort ?? 0)
  return { id: info.lastInsertRowid }
})
