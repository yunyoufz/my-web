import { createHmac, timingSafeEqual } from 'node:crypto'

// 后台鉴权（轻量实现）：
// - 密码：环境变量 ADMIN_PASSWORD，未设置时使用默认值并打印警告（生产务必设置）
// - 令牌：HMAC 签名的 `过期时间戳.签名`，HttpOnly Cookie 传输，有效期 7 天
const PASSWORD = process.env.ADMIN_PASSWORD || 'yunyou-admin'
const SECRET = process.env.ADMIN_SECRET || `yunyou-${PASSWORD}-secret`
export const ADMIN_COOKIE = 'admin_token'
const TTL_MS = 7 * 24 * 3600 * 1000

if (!process.env.ADMIN_PASSWORD) {
  console.warn('[auth] 未设置 ADMIN_PASSWORD 环境变量，正在使用默认密码 "yunyou-admin"，生产环境请务必设置！')
}

function hmac(data: string): string {
  return createHmac('sha256', SECRET).update(data).digest('hex')
}

export function verifyPassword(input: string): boolean {
  const a = Buffer.from(String(input ?? ''))
  const b = Buffer.from(PASSWORD)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function signToken(): string {
  const exp = Date.now() + TTL_MS
  return `${exp}.${hmac(String(exp))}`
}

export function verifyToken(token?: string | null): boolean {
  if (!token) return false
  const dot = token.lastIndexOf('.')
  if (dot <= 0) return false
  const expStr = token.slice(0, dot)
  const sig = token.slice(dot + 1)
  const expect = hmac(expStr)
  const a = Buffer.from(sig)
  const b = Buffer.from(expect)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false
  const exp = Number(expStr)
  return Number.isFinite(exp) && exp > Date.now()
}
