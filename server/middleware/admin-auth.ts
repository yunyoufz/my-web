import { ADMIN_COOKIE, verifyToken } from '../utils/auth'

// Nitro 全局中间件：拦截所有 /api/admin/** 请求（login/logout 除外），校验签名 Cookie
export default defineEventHandler((event) => {
  const path = event.path || ''
  if (!path.startsWith('/api/admin')) return

  // 登录/登出接口放行
  if (path === '/api/admin/login' || path === '/api/admin/logout' || path === '/api/admin/me') return

  const token = getCookie(event, ADMIN_COOKIE)
  if (!verifyToken(token)) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }
})
