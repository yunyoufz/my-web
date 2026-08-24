import { mkdirSync, existsSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import formidable from 'formidable'

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

// POST /api/admin/upload —— 接收图片，存入 public/uploads/，返回 /uploads/xxx 路径
export default defineEventHandler(async (event) => {
  const uploadDir = join(process.cwd(), 'public', 'uploads')
  if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true })

  const form = formidable({
    uploadDir,
    keepExtensions: true,
    maxFileSize: 5 * 1024 * 1024, // 5MB
    filename: (_name, ext) => `${randomUUID()}${ext}`
  })

  const [fields, files] = await form.parse(event.node.req)
  const file = (files.file as any)?.[0] ?? (files.image as any)?.[0]
  if (!file) {
    throw createError({ statusCode: 400, statusMessage: 'no file' })
  }

  // 安全校验：仅允许常见图片 MIME 类型，拒绝其余文件（删除已落盘的临时文件）
  if (!ALLOWED.has(file.mimetype)) {
    try { unlinkSync(file.filepath) } catch {}
    throw createError({ statusCode: 400, statusMessage: `不支持的文件类型：${file.mimetype}，仅允许 jpg/png/webp/gif` })
  }

  const url = `/uploads/${file.newFilename ?? file.filename}`
  return { url }
})

