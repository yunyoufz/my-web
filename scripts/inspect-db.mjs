import initSqlJs from 'sql.js'
import { join } from 'node:path'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'

const DB_PATH = join(process.cwd(), '.data', 'site.sqlite')
const SQL = await initSqlJs({ locateFile: (f) => join(process.cwd(), 'node_modules', 'sql.js', 'dist', f) })
const db = new SQL.Database(readFileSync(DB_PATH))
function all(sql) { const s = db.prepare(sql); const r = []; while (s.step()) r.push(s.getAsObject()); s.free(); return r }

const root = join(process.cwd(), 'public', 'uploads', 'products')
const entries = readdirSync(root)
const dirs = entries.filter(e => statSync(join(root, e)).isDirectory())
console.log('products/ 顶层条目:', entries.length, '其中目录:', dirs.join(', '))

// 从产品引用反推 slug -> category_id 映射
const prods = all('SELECT id, category_id, images, content_html FROM products')
const map = {}
for (const p of prods) {
  const urls = [...(p.images ? JSON.parse(p.images || '[]') : []), ...(p.content_html || '').matchAll(/\/uploads\/products\/([^/]+)\//g).map(m => m[0])]
  for (const u of urls) {
    const m = /\/uploads\/products\/([^/]+)\//.exec(u)
    if (m && m[1]) map[m[1]] = p.category_id
  }
}
console.log('\nslug -> category_id 映射:')
console.log(JSON.stringify(map, null, 0))

// 校验：映射的 slug 目录是否真实存在
console.log('\n目录存在性:')
for (const slug of Object.keys(map)) {
  const d = join(root, slug)
  console.log(`  ${slug} -> cat ${map[slug]}: ${existsSync(d) && statSync(d).isDirectory() ? '目录存在' : '!!缺失'}`, existsSync(d) ? readdirSync(d).join(',') : '')
}

// 是否还有其他表引用 /uploads/products/
for (const t of ['news', 'banners', 'site_assets', 'company_info']) {
  const cols = all(`PRAGMA table_info(${t})`).map(c => c.name)
  for (const c of cols) {
    const hit = db.exec(`SELECT count(*) FROM ${t} WHERE ${c} LIKE '%/uploads/products/%'`).length
    if (hit) {
      const n = db.exec(`SELECT count(*) FROM ${t} WHERE ${c} LIKE '%/uploads/products/%'`)[0].values[0][0]
      if (n) console.log(`其它表引用: ${t}.${c} = ${n} 行`)
    }
  }
}
