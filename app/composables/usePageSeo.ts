// 页面级 SEO：title / description / OG / canonical / hreflang / JSON-LD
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

  const brand = locale.value === 'en' ? 'Yunyou Textile' : '绍兴柯桥运优纺织有限公司'
  const fullTitle = opts.titleOnly ? opts.title : `${opts.title} | ${brand}`

  const meta = [
    { name: 'description', content: opts.description },
    { property: 'og:site_name', content: brand },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: opts.description },
    { property: 'og:type', content: 'website' }
  ]
  if (opts.ogImage) meta.push({ property: 'og:image', content: opts.ogImage.startsWith('http') ? opts.ogImage : siteUrl + opts.ogImage })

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
