import { deleteUploadFiles } from '~~/server/utils/uploads-cleanup'

// POST /api/admin/upload-delete { url } —— 删除一张已上传的图片（替换/清空时清理旧文件，避免垃圾数据）
// 仅允许删除 public/uploads 之内、且确为 /uploads/ 开头的文件（边界校验在 deleteUploadFiles 内）
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const url = body?.url
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) {
    throw createError({ statusCode: 400, message: '无效的图片路径' })
  }
  deleteUploadFiles([url])
  return { ok: true }
})
