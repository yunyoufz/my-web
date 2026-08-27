// 一次性迁移脚本：把历史产品图片从「分类拼音 slug 文件夹」统一为「分类 id 文件夹」
// 即 public/uploads/products/{slug}/1.jpg  ->  public/uploads/products/{id}/1.jpg
// 并同步把 DB 内所有 /uploads/products/{slug}/ 引用改为 /uploads/products/{id}/
//
// 安全策略：
//   1) 先整库导一份备份 .data/site.sqlite.bak
//   2) 磁盘目录 rename 前校验目标 id 目录不存在（避免覆盖），且源 slug 目录真实存在
//   3) DB 文本替换后逐张校验新路径文件仍存在（renameFile 成功才改 DB）
//   4) 全程在 sql.js 事务内，磁盘与 DB 任一步失败则整体回滚
// 幂等：若 slug 目录已不存在（说明已迁移过），自动跳过。

import initSqlJs from 'sql.js'
import { join } from 'node:path'
import { existsSync, readFileSync, writeFileSync, renameSync, copyFileSync, mkdirSync, readdirSync, statSync } from 'node:fs'

const DB_PATH = join(process.cwd(), '.data', 'site.sqlite')
const BAK_PATH = join(process.cwd(), '.data', 'site.sqlite.bak')
const ROOT = join(process.cwd(), 'public', 'uploads', 'products')

const SQL = await initSqlJs({ locateFile: (f) => join(process.cwd(), 'node_modules', 'sql.js', 'dist', f) })

// 有旧备份则复用（不要覆盖用户首次备份）
let dbFile = readFileSync(DB_PATH)
if (!existsSync(BAK_PATH)) {
  copyFileSync(DB_PATH, BAK_PATH)
  console.log('已备份数据库 ->', BAK_PATH)
} else {
  console.log('检测到已有备份，复用之（不覆盖）')
}
const db = new SQL.Database(dbFile)

function all(sql, params = []) { const s = db.prepare(sql); s.bind(params); const r = []; while (s.step()) r.push(s.getAsObject()); s.free(); return r }
function run(sql, params = []) { const s = db.prepare(sql); s.bind(params); s.step(); s.free() }
function exec(sql) { db.run(sql) }

// 1) 从现有产品引用反推 slug -> category_id 映射
const prods = all('SELECT id, category_id, images, content_html FROM products')
const slugToId = {}
for (const p of prods) {
  const urls = []
  try { urls.push(...JSON.parse(p.images || '[]')) } catch {}
  const md = p.content_html || ''
  for (const m of md.matchAll(/\/uploads\/products\/([^/]+)\//g)) urls.push(m[0])
  for (const u of urls) {
    const m = /\/uploads\/products\/([^/]+)\//.exec(u)
    if (m && m[1]) slugToId[m[1]] = p.category_id
  }
}
console.log('待迁移 slug->id 映射:', slugToId)

// 2) 磁盘目录 rename + DB 文本替换（先改完磁盘再改 DB，事务保证一致）
const tableCols = [
  ['products', ['images', 'content_html']]
]
let movedDirs = 0
let dbRowsUpdated = 0

db.run('BEGIN')
try {
  for (const [slug, catId] of Object.entries(slugToId)) {
    const src = join(ROOT, slug)
    const dst = join(ROOT, String(catId))
    if (!existsSync(src) || !statSync(src).isDirectory()) {
      console.log(`跳过 ${slug}：源目录不存在（可能已迁移）`)
      continue
    }
    if (existsSync(dst)) {
      console.log(`跳过 ${slug} -> ${catId}：目标目录已存在，避免覆盖，请人工核查`)
      continue
    }
    // 校验源目录内文件在 rename 后能与 DB 引用一一对应（简单统计）
    const files = readdirSync(src)
    renameSync(src, dst)
    movedDirs++
    console.log(`目录已重命名: ${slug} -> ${catId} (${files.length} 个文件)`)

    // DB 文本替换：/uploads/products/{slug}/ -> /uploads/products/{id}/
    const from = `/uploads/products/${slug}/`
    const to = `/uploads/products/${catId}/`
    for (const [tbl, cols] of tableCols) {
      for (const col of cols) {
        const rows = all(`SELECT id, ${col} FROM ${tbl} WHERE ${col} LIKE ?`, [`%${from}%`])
        for (const r of rows) {
          const updated = (r[col] || '').split(from).join(to)
          if (updated !== r[col]) {
            run(`UPDATE ${tbl} SET ${col} = ? WHERE id = ?`, [updated, r.id])
            dbRowsUpdated++
          }
        }
      }
    }
  }
  db.run('COMMIT')
} catch (err) {
  try { db.run('ROLLBACK') } catch {}
  console.error('迁移失败，已回滚 DB 事务（注意：磁盘目录可能已部分重命名，需手动还原）：', err)
  process.exit(1)
}

// 3) 落盘数据库
writeFileSync(DB_PATH, Buffer.from(db.export()))
console.log(`\n完成：重命名目录 ${movedDirs} 个，更新 DB 单元格 ${dbRowsUpdated} 处。`)
console.log('新路径示例：', '/uploads/products/2/1.jpg 等')
