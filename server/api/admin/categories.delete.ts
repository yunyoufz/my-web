import { getDb } from '~~/server/db/sqlite'

// DELETE /api/admin/categories?id=xxx
// 安全校验：有子分类 / 有产品 均禁止删除，返回中文提示
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const id = Number(getQuery(event).id)
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: '缺少分类 id' })
  }
  const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as any
  if (!cat) {
    throw createError({ statusCode: 404, statusMessage: '分类不存在' })
  }
  // 1. 有子分类 → 禁止删除
  const children = db.prepare('SELECT id FROM categories WHERE parent_id = ?').all(id) as any[]
  if (children.length > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: `该分类下有 ${children.length} 个子分类，请先删除子分类`
    })
  }
  // 2. 分类（已确保无子分类）下有关联产品 → 禁止删除
  const prodCount = (db.prepare('SELECT COUNT(*) AS c FROM products WHERE category_id = ?').get(id) as any).c
  if (Number(prodCount) > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: `该分类下存在 ${Number(prodCount)} 个产品，请先移除后再删除`
    })
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(id)
  return { ok: true }
})
