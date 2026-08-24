import { getDb } from '~~/server/db/sqlite'

// POST /api/admin/company —— 编辑企业信息（单条，upsert）
// body: { name, intro, contact, address, logo, icp, stats: {value,label}[], milestones: {year,text}[] }
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  // stats / milestones 数组 → JSON 字符串入库
  const statsJson = Array.isArray(body.stats) ? JSON.stringify(body.stats) : (body.stats ?? '[]')
  const milestonesJson = Array.isArray(body.milestones) ? JSON.stringify(body.milestones) : (body.milestones ?? '[]')
  const existing = db.prepare('SELECT * FROM company_info ORDER BY id DESC LIMIT 1').get() as any
  if (existing) {
    db.prepare('UPDATE company_info SET name=?, intro=?, contact=?, address=?, logo=?, icp=?, stats=?, milestones=? WHERE id=?').run(
      body.name ?? existing.name,
      body.intro ?? existing.intro,
      body.contact ?? existing.contact,
      body.address ?? existing.address,
      body.logo ?? existing.logo,
      body.icp ?? existing.icp ?? '',
      statsJson,
      milestonesJson,
      existing.id
    )
  } else {
    db.prepare('INSERT INTO company_info (name, intro, contact, address, logo, icp, stats, milestones) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
      body.name ?? '',
      body.intro ?? '',
      body.contact ?? '',
      body.address ?? '',
      body.logo ?? '',
      body.icp ?? '',
      statsJson,
      milestonesJson
    )
  }
  return { ok: true }
})

