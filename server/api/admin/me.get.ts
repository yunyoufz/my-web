import { verifyToken } from '../../utils/auth'

// GET /api/admin/me —— 前端判断登录态用（getCookie 由 nitro 自动导入）
export default defineEventHandler((event) => {
  const ok = verifyToken(getCookie(event, ADMIN_COOKIE))
  if (!ok) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  return { ok: true }
})

