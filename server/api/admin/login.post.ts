import { ADMIN_COOKIE, signToken, verifyPassword } from '../../utils/auth'

// POST /api/admin/login —— body: { password }，成功后种 HttpOnly Cookie
export default defineEventHandler(async (event) => {
  const body = await readBody(event).catch(() => ({}))
  if (!verifyPassword(body?.password)) {
    // 轻量防爆破：失败延迟 800ms
    await new Promise((r) => setTimeout(r, 800))
    throw createError({ statusCode: 401, statusMessage: '密码错误' })
  }
  setCookie(event, ADMIN_COOKIE, signToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 3600,
    path: '/'
  })
  return { ok: true }
})
