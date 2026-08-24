export default defineNuxtRouteMiddleware(async (to) => {
  // 全局守卫：仅拦截 /admin/**（登录页除外），SSR 与客户端均生效
  if (!to.path.startsWith('/admin')) return
  if (to.path === '/admin/login') return

  // SSR 阶段透传浏览器 Cookie 给 API 校验
  const headers = import.meta.server ? useRequestHeaders(['cookie']) : undefined
  try {
    await $fetch('/api/admin/me', { headers })
  } catch {
    return navigateTo('/admin/login', { replace: true })
  }
})
