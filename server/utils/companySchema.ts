import { getDb } from '~~/server/db/sqlite'

// 运行时幂等确保 company_info 含「可后台化」新增列。
// 本项目约定表结构由 .data/site.sqlite 本身维护、sqlite.ts 不含迁移，
// 新增列需在首次写入前存在，这里做幂等 ALTER（列已存在则跳过），不破坏该约束。
const COLUMNS = [
  'about_image', 'wechat_qr', 'doc_form_url',
  'hero_eyebrow', 'hero_subtitle', 'hero_default_title',
  'seo_about', 'seo_home', 'seo_contact', 'advantages',
  'seo_products', 'seo_news', 'seo_news_detail',
  'name_en', 'city'
]

export async function ensureCompanyColumns() {
  const db = await getDb()
  const cols = (db.prepare('PRAGMA table_info(company_info)').all() as any[]).map((c: any) => c.name)
  for (const c of COLUMNS) {
    if (!cols.includes(c)) {
      db.prepare(`ALTER TABLE company_info ADD COLUMN ${c} TEXT`).run()
    }
  }
}

// 将 DB 的 snake_case 列统一映射为前端使用的 camelCase（stats/milestones/advantages 已在调用处解析为对象）
export function normalizeCompany(row: any) {
  if (!row) return row
  return {
    ...row,
    aboutImage: row.about_image ?? '',
    wechatQr: row.wechat_qr ?? '',
    docFormUrl: row.doc_form_url ?? '',
    nameEn: row.name_en ?? '',
    heroEyebrow: row.hero_eyebrow ?? '',
    heroSubtitle: row.hero_subtitle ?? '',
    heroDefaultTitle: row.hero_default_title ?? '',
    seoAbout: row.seo_about ?? '',
    seoHome: row.seo_home ?? '',
    seoContact: row.seo_contact ?? '',
    seoProducts: row.seo_products ?? '',
    seoNews: row.seo_news ?? '',
    seoNewsDetail: row.seo_news_detail ?? '',
    city: row.city ?? ''
  }
}
