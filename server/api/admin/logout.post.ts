import { ADMIN_COOKIE } from '../../utils/auth'

// POST /api/admin/logout —— 清除登录 Cookie
export default defineEventHandler((event) => {
  deleteCookie(event, ADMIN_COOKIE, { path: '/' })
  return { ok: true }
})
