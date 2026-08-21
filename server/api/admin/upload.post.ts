import { mkdirSync, existsSync } from 'node:fs'
import { join, extname } from 'node:path'
import { randomUUID } from 'node:crypto'
import formidable from 'formidable'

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
  const url = `/uploads/${file.newFilename ?? file.filename}`
  return { url }
})
