import { unlinkSync, existsSync } from 'node:fs'
import { join } from 'node:path'

// public/uploads 根目录，删除图片时做边界校验，防止越权删除该目录之外的文件
const UPLOAD_ROOT = join(process.cwd(), 'public', 'uploads')

// 从一段或多段内容（markdown/html）中提取所有 /uploads/... 引用路径并去重
export function collectUploadPaths(...contents: string[]): string[] {
  const set = new Set<string>()
  for (const c of contents) {
    if (!c) continue
    const matched = c.match(/\/uploads\/[^\s"'<>)]+/g) || []
    matched.forEach((p) => set.add(p))
  }
  return Array.from(set)
}

// 删除磁盘上的上传文件（仅限 public/uploads 之内，失败仅记录不阻断）
// 注意：URL 路径形如 /uploads/{type}/xxx，落盘在 public/uploads/{type}/xxx，
// 回拼磁盘路径时必须补上 public 一层，否则边界校验不通过导致删不掉。
export function deleteUploadFiles(paths: string[]) {
  for (const p of paths) {
    try {
      const abs = join(process.cwd(), 'public', p.replace(/^\//, ''))
      if (abs.startsWith(UPLOAD_ROOT) && existsSync(abs)) {
        unlinkSync(abs)
      }
    } catch (e) {
      console.error('[uploads] 删除图片失败：', p, e)
    }
  }
}
