// 后台仅 dev 守卫：生产态访问 /admin 直接 404
export default defineNuxtRouteMiddleware((to) => {
  if (!import.meta.dev && to.path.startsWith('/admin')) {
    throw createError({ statusCode: 404, statusMessage: 'not found' })
  }
})
