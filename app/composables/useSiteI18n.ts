import type { Locale } from '~/utils/i18n'

// 站点轻量 i18n：语言由路由 /en 前缀决定，无需 cookie 状态
export function useSiteI18n() {
  const route = useRoute()

  const locale = computed<Locale>(() =>
    route.path === '/en' || route.path.startsWith('/en/') ? 'en' : 'zh'
  )
  const t = computed(() => dict(locale.value))

  // 为内部路径加上当前语言前缀
  function localePath(p: string): string {
    if (locale.value === 'en') return p === '/' ? '/en' : `/en${p}`
    return p
  }

  // 语言切换目标路径（当前路径加/去 /en 前缀）
  const langSwitchPath = computed(() => {
    const p = route.path
    if (p === '/en') return '/'
    if (p.startsWith('/en/')) return p.slice(3)
    return p === '/' ? '/en' : `/en${p}`
  })

  return { locale, t, localePath, langSwitchPath }
}
