// 页面级 SEO：title / description / OG / canonical / hreflang / JSON-LD
// 说明：本函数为同步（不再 await），useHead 必须在组件 setup 同步上下文中调用，
// 否则 prerender/SSR 时 useNuxtApp 取不到实例会抛 E1001。company 用响应式 ref + computed，
// company 数据加载完成后会自动回填到 meta。
import { computed } from 'vue'
import { useCompany } from '~/composables/useCompany'
export function usePageSeo(opts: {
  title: string
  description: string
  canonicalPath: string
  ogImage?: string
  titleOnly?: boolean
  jsonLd?: Record<string, any>[]
}) {
  const config = useRuntimeConfig()
  const siteUrl = (config.public.siteUrl as string) || ''
  const { locale, t } = useSiteI18n()

  // canonicalPath 传入当前语言的实际路径，据此推导中英对应路径
  const path = opts.canonicalPath
  const zhPath = path === '/en' || path.startsWith('/en/') ? (path === '/en' ? '/' : path.slice(3)) : path
  const enPath = zhPath === '/' ? '/en' : `/en${zhPath}`

  // 品牌名：中英文均读后台 company（响应式）。英文优先 name_en，库空则回退中文 name（不写死任何企业名）
  const { data: company } = useCompany()
  const brand = computed(() => {
    if (locale.value === 'en') return (company.value?.nameEn as string) || company.value?.name || ''
    return company.value?.name || ''
  })
  const fullTitle = computed(() => opts.titleOnly ? opts.title : `${opts.title} | ${brand.value}`)

  const meta = computed(() => {
    const m = [
      { name: 'description', content: opts.description },
      { property: 'og:site_name', content: brand.value },
      { property: 'og:title', content: fullTitle.value },
      { property: 'og:description', content: opts.description },
      { property: 'og:type', content: 'website' }
    ]
    if (opts.ogImage) m.push({ property: 'og:image', content: opts.ogImage.startsWith('http') ? opts.ogImage : siteUrl + opts.ogImage })
    return m
  })

  useHead({
    title: fullTitle,
    meta,
    link: [
      { rel: 'canonical', href: siteUrl + path },
      { rel: 'alternate', hreflang: 'zh', href: siteUrl + zhPath },
      { rel: 'alternate', hreflang: 'en', href: siteUrl + enPath },
      { rel: 'alternate', hreflang: 'x-default', href: siteUrl + zhPath }
    ],
    script: opts.jsonLd?.map((d) => ({
      type: 'application/ld+json',
      innerHTML: JSON.stringify(d)
    }))
  })

  // 供模板使用的品牌名（避免页面重复引入 t）
  return { t: t.value }
}
