import { getDb } from '~~/server/db/sqlite'

// GET /api/admin/categories —— 返回全部分类（一级，扁平列表，按 sort、id 排序）
// 旧逻辑按 parent_id IS NULL / NOT NULL 拆分父子，但库里顶级分类 parent_id 存在 0 与 NULL 混用，
// 导致大量分类沦为“孤儿”被丢弃；改为一级后直接返回全部，下拉/表格即可完整展示。
export default defineEventHandler(async () => {
  const db = await getDb()
  const rows = db.prepare('SELECT * FROM categories ORDER BY sort ASC, id ASC').all()
  return rows
})
