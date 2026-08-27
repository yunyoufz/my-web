// 全站共享类型（与公开 API 返回结构对齐）

export interface Category {
  id: number
  name: string
  parent_id?: number | null
  sort?: number
}

export interface Product {
  id: number
  slug: string
  title: string
  name?: string
  category: string
  categoryId: number
  spec: string
  priceRange: string
  images: string[]
  status?: number
  sort?: number
  featured?: number
}

export interface ProductDetail extends Product {
  body: string
}

export interface NewsItem {
  id: number
  slug: string
  title: string
  cover: string
  summary: string
  createdAt: string
}

export interface NewsDetail extends NewsItem {
  body: string
}

export interface SiteAsset {
  id: number
  type: 'qualification' | 'partner' | string
  name: string
  image: string
  link: string
  sort: number
  status: number
}

export interface CompanyInfo {
  id?: number
  name: string
  nameEn?: string
  intro: string
  contact: string
  address: string
  city?: string
  logo: string
  icp?: string
  stats?: { value: string; label: string }[]
  milestones?: { year: string; text: string }[]
  // 关于页配图 / 微信二维码 / 腾讯文档表单链接
  aboutImage?: string
  wechatQr?: string
  docFormUrl?: string
  // Hero 主视觉文案
  heroEyebrow?: string
  heroSubtitle?: string
  heroDefaultTitle?: string
  // 核心优势（首页）
  advantages?: { icon: string; title: string; desc: string }[]
  // SEO 描述（后台化，单语中文；空则无 meta description）
  seoAbout?: string
  seoHome?: string
  seoContact?: string
  seoProducts?: string
  seoNews?: string
  seoNewsDetail?: string
}

export interface Banner {
  image: string
  title: string
  link: string
}
