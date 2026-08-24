import { getDb } from '~~/server/db/sqlite'

// GET /sitemap.xml —— 中英双语全站地图（构建期从 DB 读取产品/新闻 slug，预渲染为静态文件）
export default defineEventHandler(async (e) => {
  const config = useRuntimeConfig()
  const siteUrl = (config.public.siteUrl as string) || ''

  const db = await getDb()
  const products = db.prepare('SELECT slug FROM products WHERE status = 1').all() as any[]
  const news = db.prepare('SELECT slug FROM news WHERE status = 1').all() as any[]

  const paths: string[] = [
    '/',
    '/products',
    '/about',
    '/contact',
    '/news',
    '/en',
    '/en/products',
    '/en/about',
    '/en/contact',
    '/en/news'
  ]
  for (const p of products) paths.push(`/products/${p.slug}`, `/en/products/${p.slug}`)
  for (const n of news) paths.push(`/news/${n.slug}`, `/en/news/${n.slug}`)

  const today = new Date().toISOString().slice(0, 10)
  const urls = paths
    .map((p) => `  <url><loc>${siteUrl}${p}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')

  setHeader(e, 'content-type', 'application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
})
