import TurndownService from 'turndown'
import matter from 'gray-matter'

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-'
})

// WangEditor 输出的是 HTML，转成 Markdown 以便 Nuxt Content 解析
export function htmlToMarkdown(html: string): string {
  if (!html) return ''
  return turndown.turndown(html)
}

interface ProductFrontmatter {
  title: string
  slug: string
  category: string
  categoryId: number
  spec: string
  priceRange: string
  images: string[]
  status: number
  sort: number
  description?: string
}

// 组装产品 Markdown 文件内容（frontmatter + 正文）
export function buildProductMarkdown(
  fm: ProductFrontmatter,
  bodyHtml: string
): string {
  const body = htmlToMarkdown(bodyHtml)
  const doc = matter.stringify(body, {
    title: fm.title,
    slug: fm.slug,
    category: fm.category,
    categoryId: fm.categoryId,
    spec: fm.spec,
    priceRange: fm.priceRange,
    images: fm.images,
    status: fm.status,
    sort: fm.sort,
    nav: false
  })
  return doc
}
