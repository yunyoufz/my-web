import { mkdirSync, existsSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { getQuery } from 'h3'
import formidable from 'formidable'

// 图片 / 视频 MIME 白名单（视频体积远大于图片，单独放宽大小上限）
const IMAGE_ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
const VIDEO_ALLOW  = new Set(['video/mp4', 'video/webm', 'video/ogg'])
// 允许的子目录类型，防止任意目录穿越
const TYPES = new Set(['news', 'products', 'assets', 'company', 'banners'])

// POST /api/admin/upload?type=news|products|assets[&categoryId=12][&media=video]
// 接收图片或视频，按 type 存入 public/uploads/{type}/（或带分类时 public/uploads/{type}/{categoryId}/），
// 返回 /uploads/{type}[/{categoryId}]/xxx
// type 由调用方通过 URL 查询传入（WangEditor 与手动上传均走查询），缺省/非法回退 news
// categoryId 仅允许纯数字（防止路径穿越），>0 时按分类归集，否则落 type 根目录
// media=video 时放宽到 100MB（图片仍为 5MB）
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  let type = String(query.type || 'news')
  if (!TYPES.has(type)) type = 'news'
  const isVideo = String(query.media || 'image') === 'video'
  const ALLOWED = isVideo ? VIDEO_ALLOW : IMAGE_ALLOWED
  const maxFileSize = isVideo ? 100 * 1024 * 1024 : 5 * 1024 * 1024
  const catRaw = String(query.categoryId || '')
  const categoryId = /^\d+$/.test(catRaw) ? catRaw : ''
  // relDir 用正斜杠表示（直接用于返回的 URL），文件系统路径再转 OS 分隔符
  const relDir = categoryId ? `${type}/${categoryId}` : type
  const uploadDir = join(process.cwd(), 'public', 'uploads', ...relDir.split('/'))
  if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true })

  const form = formidable({
    uploadDir,
    keepExtensions: true,
    maxFileSize,
    filename: (_name, ext) => `${randomUUID()}${ext}`
  })

  const [fields, files] = await form.parse(event.node.req)
  const file = (files.file as any)?.[0] ?? (files.image as any)?.[0] ?? (files.wangeditorUploadedVideo as any)?.[0]
  if (!file) {
    throw createError({ statusCode: 400, statusMessage: 'no file' })
  }

  // 安全校验：仅允许白名单 MIME 类型，拒绝其余文件（删除已落盘的临时文件）
  if (!ALLOWED.has(file.mimetype)) {
    try { unlinkSync(file.filepath) } catch {}
    const hint = isVideo ? 'mp4/webm/ogg 视频' : 'jpg/png/webp/gif 图片'
    throw createError({ statusCode: 400, statusMessage: `不支持的文件类型：${file.mimetype}，仅允许 ${hint}` })
  }

  const url = `/uploads/${relDir}/${file.newFilename ?? file.filename}`
  return { url }
})

