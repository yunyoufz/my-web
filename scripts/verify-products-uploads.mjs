// 校验：products 下所有 DB 引用的图片文件都真实存在磁盘（迁移后一致性核对）
import initSqlJs from 'sql.js'
import { join } from 'node:path'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'

const DB_PATH = join(process.cwd(), '.data', 'site.sqlite')
const ROOT = join(process.cwd(), 'public', 'uploads', 'products')
const SQL = await initSqlJs({ locateFile: (f) => join(process.cwd(), 'node_modules', 'sql.js', 'dist', f) })
const db = new SQL.Database(readFileSync(DB_PATH))
function all(sql, params = []) { const s = db.prepare(sql); s.bind(params); const r = []; while (s.step()) r.push(s.getAsObject()); s.free(); return r }

const prods = all('SELECT id, category_id, images, content_html FROM products')
const refs = [] // {prod, url}
for (const p of prods) {
  let imgs = []
  try { imgs = JSON.parse(p.images || '[]') } catch {}
  const md = p.content_html || ''
  const mdUrls = [...md.matchAll(/\/uploads\/products\/[^\s"')]+/g)].map(m => m[0])
  for (const u of [...new Set([...imgs, ...mdUrls])]) {
    refs.push({ prod: p.id, cat: p.category_id, url: u })
  }
}

let missing = 0
const byCat = {}
for (const r of refs) {
  const abs = join(process.cwd(), 'public', r.url.replace(/^\//, ''))
  const ok = existsSync(abs)
  byCat[r.cat] = (byCat[r.cat] || 0) + 1
  if (!ok) {
    missing++
    console.log(`!! 缺失 产品#${r.prod} cat=${r.cat} ${r.url}`)
  }
}
console.log('DB 引用总条数:', refs.length)
console.log('各分类引用数:', JSON.stringify(byCat))
console.log('磁盘缺失文件数:', missing)
console.log('磁盘 products 目录:', readdirSync(ROOT).join(', '))

// 反向：磁盘文件是否有未被引用的（孤儿）
const diskFiles = []
for (const d of readdirSync(ROOT)) {
  const dd = join(ROOT, d)
  if (statSync(dd).isDirectory()) for (const f of readdirSync(dd)) diskFiles.push(`/uploads/products/${d}/${f}`)
}
const refSet = new Set(refs.map(r => r.url))
const orphans = diskFiles.filter(f => !refSet.has(f))
console.log('磁盘文件总数:', diskFiles.length, '孤儿文件:', orphans.length, orphans.join(', '))
console.log(missing === 0 && orphans.length === 0 ? '\n✅ 校验通过：DB 引用与磁盘文件一致' : '\n⚠️ 存在不一致，需处理')
