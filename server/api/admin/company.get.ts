import { getDb } from '~~/server/db/sqlite'
import { ensureCompanyColumns, normalizeCompany } from '~~/server/utils/companySchema'

// GET /api/admin/company —— 后台企业信息（stats/milestones/advantages JSON 解析为数组）
export default defineEventHandler(async () => {
  await ensureCompanyColumns()
  const db = await getDb()
  const row = db.prepare('SELECT * FROM company_info ORDER BY id DESC LIMIT 1').get() as any
  if (!row) return {}
  // 解析 JSON 列：首页统计数字 / 发展历程 / 核心优势
  try {
    row.stats = JSON.parse(row.stats || '[]')
  } catch {
    row.stats = []
  }
  try {
    row.milestones = JSON.parse(row.milestones || '[]')
  } catch {
    row.milestones = []
  }
  try {
    row.advantages = JSON.parse(row.advantages || '[]')
  } catch {
    row.advantages = []
  }
  return normalizeCompany(row)
})
