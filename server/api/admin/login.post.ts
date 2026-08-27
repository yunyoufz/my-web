import { ADMIN_COOKIE, signToken, verifyPassword } from '../../utils/auth'

// POST /api/admin/login —— body: { password }，成功后种 HttpOnly Cookie
export default defineEventHandler(async (event) => {
  const body = await readBody(event).catch(() => ({}))
  if (!verifyPassword(body?.password)) {
    // 轻量防爆破：失败延迟 800ms
    await new Promise((r) => setTimeout(r, 800))
    throw createError({ statusCode: 401, statusMessage: '密码错误' })
  }
  // secure 标志：默认生产环境（NODE_ENV=production）为 true（需 HTTPS）；
  // 若运维在 HTTP（无 TLS 终止）环境部署后台，可在 .env.* 设 COOKIE_SECURE=false 允许 HTTP 登录。
  // 优先级：COOKIE_SECURE 环境变量 > NODE_ENV 推断。
  const cookieSecure = process.env.COOKIE_SECURE !== undefined
    ? process.env.COOKIE_SECURE === 'true'
    : process.env.NODE_ENV === 'production'
  setCookie(event, ADMIN_COOKIE, signToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure,
    maxAge: 7 * 24 * 3600,
    path: '/'
  })
  return { ok: true }
})
