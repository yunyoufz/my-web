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
  intro: string
  contact: string
  address: string
  logo: string
  icp?: string
  stats?: { value: string; label: string }[]
  milestones?: { year: string; text: string }[]
}

export interface Banner {
  image: string
  title: string
  link: string
}
