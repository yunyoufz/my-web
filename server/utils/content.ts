import { join } from 'node:path'
import { writeFileSync, unlinkSync, existsSync, mkdirSync } from 'node:fs'

const CONTENT_DIR = join(process.cwd(), 'content', 'products')

function ensureDir() {
  if (!existsSync(CONTENT_DIR)) mkdirSync(CONTENT_DIR, { recursive: true })
}

// 写产品 Markdown 文件（slug 作为文件名）
export function writeProductMarkdown(slug: string, content: string) {
  ensureDir()
  const file = join(CONTENT_DIR, `${slug}.md`)
  writeFileSync(file, content, 'utf-8')
}

// 删除产品 Markdown 文件
export function deleteProductMarkdown(slug: string) {
  const file = join(CONTENT_DIR, `${slug}.md`)
  if (existsSync(file)) unlinkSync(file)
}
