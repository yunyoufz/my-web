import initSqlJs from 'sql.js'
import { join } from 'node:path'
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'

// sql.js（WASM，零原生编译）实现 SQLite 文件存储
// 数据库文件 .data/site.sqlite，写操作后持久化回磁盘
const DATA_DIR = join(process.cwd(), '.data')
const DB_PATH = join(DATA_DIR, 'site.sqlite')

let SQL: any
let _db: any
let _promise: Promise<any> | null = null

async function createDb(): Promise<any> {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
  SQL = await initSqlJs({
    locateFile: (file: string) => join(process.cwd(), 'node_modules', 'sql.js', 'dist', file)
  })
  if (existsSync(DB_PATH)) {
    _db = new SQL.Database(readFileSync(DB_PATH))
  } else {
    _db = new SQL.Database()
  }
  initSchema()
  return makeWrapper()
}

function initSchema() {
  _db.run(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    parent_id INTEGER,
    name TEXT NOT NULL,
    sort INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    spec TEXT DEFAULT '',
    price_range TEXT DEFAULT '',
    images TEXT DEFAULT '[]',
    content_md TEXT DEFAULT '',
    status INTEGER DEFAULT 1,
    sort INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );
  CREATE TABLE IF NOT EXISTS banners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image TEXT NOT NULL,
    title TEXT DEFAULT '',
    link TEXT DEFAULT '',
    sort INTEGER DEFAULT 0,
    status INTEGER DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS company_info (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT DEFAULT '',
    intro TEXT DEFAULT '',
    contact TEXT DEFAULT '',
    address TEXT DEFAULT '',
    logo TEXT DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS news (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    cover TEXT DEFAULT '',
    summary TEXT DEFAULT '',
    content_md TEXT DEFAULT '',
    status INTEGER DEFAULT 1,
    sort INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );
  CREATE TABLE IF NOT EXISTS site_assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    name TEXT DEFAULT '',
    image TEXT DEFAULT '',
    link TEXT DEFAULT '',
    sort INTEGER DEFAULT 0,
    status INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );
  `)
  // 迁移：老库补 stats 列（已存在则忽略报错）
  try {
    _db.run(`ALTER TABLE company_info ADD COLUMN stats TEXT DEFAULT '[]'`)
  } catch {}
  // 迁移：老库补 ICP 备案号列
  try {
    _db.run(`ALTER TABLE company_info ADD COLUMN icp TEXT DEFAULT ''`)
  } catch {}
  // 迁移：老库补「发展历程」列（JSON [{year,text}]，后台可编辑，前端不再写死）
  try {
    _db.run(`ALTER TABLE company_info ADD COLUMN milestones TEXT DEFAULT '[]'`)
  } catch {}
  // 存量库兜底：已有 company_info 行但 milestones 为空时补默认值（seed 不会再跑）
  try {
    const _defaultMilestones = JSON.stringify([
      { year: '2013', text: '公司成立于绍兴柯桥，专注纺织品贸易与进出口。' },
      { year: '2016', text: '构建广州中大、盛泽采购网络，完善供应链体系。' },
      { year: '2020', text: '形成面料、辅料、成品三大品类一站式服务能力。' },
      { year: '至今', text: '持续整合轻纺城生态资源，深化产需对接。' }
    ])
    _db.run(`UPDATE company_info SET milestones = '${_defaultMilestones}' WHERE milestones IS NULL OR milestones = '' OR milestones = '[]'`)
  } catch {}
  // 迁移：产品加首页展示标识列
  try {
    _db.run(`ALTER TABLE products ADD COLUMN featured INTEGER DEFAULT 0`)
  } catch {}
  persist()
}

function persist() {
  const data = _db.export()
  writeFileSync(DB_PATH, Buffer.from(data))
}

function makeWrapper() {
  return {
    prepare(sql: string) {
      return {
        all: (...params: any[]) => {
          const stmt = _db.prepare(sql)
          stmt.bind(params)
          const rows: any[] = []
          while (stmt.step()) rows.push(stmt.getAsObject())
          stmt.free()
          return rows
        },
        get: (...params: any[]) => {
          const stmt = _db.prepare(sql)
          stmt.bind(params)
          let row: any = null
          if (stmt.step()) row = stmt.getAsObject()
          stmt.free()
          return row
        },
        run: (...params: any[]) => {
          const stmt = _db.prepare(sql)
          stmt.bind(params)
          stmt.step()
          stmt.free()
          persist()
          return {}
        }
      }
    },
    lastInsertId(): number {
      const r = _db.exec('SELECT last_insert_rowid() AS id')
      return r[0]?.values[0]?.[0] ?? 0
    },
    // 事务封装：批量写操作只落盘一次（sql.js 每次 persist 都是全量 export，逐条写代价高）
    transaction<T>(fn: () => T): T {
      _db.run('BEGIN')
      try {
        const result = fn()
        _db.run('COMMIT')
        persist()
        return result
      } catch (err) {
        try { _db.run('ROLLBACK') } catch {}
        throw err
      }
    }
  }
}

// 懒加载（避免顶层 await）
export function getDb(): Promise<any> {
  if (!_promise) _promise = createDb()
  return _promise
}
