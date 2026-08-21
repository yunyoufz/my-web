import { getDb } from '~~/server/db/sqlite'

// POST /api/admin/company —— 编辑企业信息（单条，upsert）
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const body = await readBody(event)
  const existing = db.prepare('SELECT * FROM company_info ORDER BY id DESC LIMIT 1').get() as any
  if (existing) {
    db.prepare('UPDATE company_info SET name=?, intro=?, contact=?, address=?, logo=? WHERE id=?').run(
      body.name ?? existing.name,
      body.intro ?? existing.intro,
      body.contact ?? existing.contact,
      body.address ?? existing.address,
      body.logo ?? existing.logo,
      existing.id
    )
  } else {
    db.prepare('INSERT INTO company_info (name, intro, contact, address, logo) VALUES (?, ?, ?, ?, ?)').run(
      body.name ?? '',
      body.intro ?? '',
      body.contact ?? '',
      body.address ?? '',
      body.logo ?? ''
    )
  }
  return { ok: true }
})
