// GET /robots.txt —— 预渲染为静态文件
export default defineEventHandler((e) => {
  const config = useRuntimeConfig()
  const siteUrl = (config.public.siteUrl as string) || ''
  setHeader(e, 'content-type', 'text/plain; charset=utf-8')
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
})
