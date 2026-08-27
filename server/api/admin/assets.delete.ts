import { getDb } from '~~/server/db/sqlite'
import { collectUploadPaths, deleteUploadFiles } from '~~/server/utils/uploads-cleanup'

// DELETE /api/admin/assets?id= —— 删除站点资产，并联代清理图片
export default defineEventHandler(async (event) => {
  const db = await getDb()
  const q = getQuery(event)
  const id = Number(q.id)
  if (!id) throw createError({ statusCode: 400, statusMessage: 'missing id' })
  const row = db.prepare('SELECT id, image FROM site_assets WHERE id = ?').get(id) as any
  if (!row) throw createError({ statusCode: 404, statusMessage: 'asset not found' })

  // 收集资产引用的上传图片（image 字段可能为单个路径或逗号分隔）
  const paths = collectUploadPaths(row.image || '')

  db.prepare('DELETE FROM site_assets WHERE id = ?').run(id)

  deleteUploadFiles(paths)

  return { ok: true }
})
