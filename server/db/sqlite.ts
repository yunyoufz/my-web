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
  `)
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
    }
  }
}

// 懒加载（避免顶层 await）
export function getDb(): Promise<any> {
  if (!_promise) _promise = createDb()
  return _promise
}
