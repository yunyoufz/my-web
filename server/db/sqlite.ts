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
  return makeWrapper()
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
