import { getDb } from '~~/server/db/sqlite'
import { ensureCompanyColumns } from '~~/server/utils/companySchema'

// POST /api/admin/company —— 编辑企业信息（单条，upsert）
// body: { name, intro, contact, address, logo, icp,
//         aboutImage, wechatQr, docFormUrl,
//         heroEyebrow, heroSubtitle, heroDefaultTitle,
//         seoAbout, seoHome, seoContact, seoProducts, seoNews, seoNewsDetail,
//         stats: {value,label}[], milestones: {year,text}[], advantages: {icon,title,desc}[] }
export default defineEventHandler(async (event) => {
  await ensureCompanyColumns()
  const db = await getDb()
  const body = await readBody(event)
  // JSON 列 → 字符串入库
  const statsJson = Array.isArray(body.stats) ? JSON.stringify(body.stats) : (body.stats ?? '[]')
  const milestonesJson = Array.isArray(body.milestones) ? JSON.stringify(body.milestones) : (body.milestones ?? '[]')
  const advantagesJson = Array.isArray(body.advantages) ? JSON.stringify(body.advantages) : (body.advantages ?? '[]')
  const existing = db.prepare('SELECT * FROM company_info ORDER BY id DESC LIMIT 1').get() as any
  if (existing) {
    db.prepare(`UPDATE company_info SET
      name=?, name_en=?, city=?, intro=?, contact=?, address=?, logo=?, icp=?, stats=?, milestones=?, advantages=?,
      about_image=?, wechat_qr=?, doc_form_url=?,
      hero_eyebrow=?, hero_subtitle=?, hero_default_title=?,
      seo_about=?, seo_home=?, seo_contact=?, seo_products=?, seo_news=?, seo_news_detail=?
      WHERE id=?`).run(
      body.name ?? existing.name,
      body.nameEn ?? existing.name_en ?? '',
      body.city ?? existing.city ?? '',
      body.intro ?? existing.intro,
      body.contact ?? existing.contact,
      body.address ?? existing.address,
      body.logo ?? existing.logo,
      body.icp ?? existing.icp ?? '',
      statsJson,
      milestonesJson,
      advantagesJson,
      body.aboutImage ?? existing.about_image ?? '',
      body.wechatQr ?? existing.wechat_qr ?? '',
      body.docFormUrl ?? existing.doc_form_url ?? '',
      body.heroEyebrow ?? existing.hero_eyebrow ?? '',
      body.heroSubtitle ?? existing.hero_subtitle ?? '',
      body.heroDefaultTitle ?? existing.hero_default_title ?? '',
      body.seoAbout ?? existing.seo_about ?? '',
      body.seoHome ?? existing.seo_home ?? '',
      body.seoContact ?? existing.seo_contact ?? '',
      body.seoProducts ?? existing.seo_products ?? '',
      body.seoNews ?? existing.seo_news ?? '',
      body.seoNewsDetail ?? existing.seo_news_detail ?? '',
      existing.id
    )
  } else {
    db.prepare(`INSERT INTO company_info
      (name, name_en, city, intro, contact, address, logo, icp, stats, milestones, advantages,
       about_image, wechat_qr, doc_form_url,
       hero_eyebrow, hero_subtitle, hero_default_title,
       seo_about, seo_home, seo_contact, seo_products, seo_news, seo_news_detail)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      body.name ?? '',
      body.nameEn ?? '',
      body.city ?? '',
      body.intro ?? '',
      body.contact ?? '',
      body.address ?? '',
      body.logo ?? '',
      body.icp ?? '',
      statsJson,
      milestonesJson,
      advantagesJson,
      body.aboutImage ?? '',
      body.wechatQr ?? '',
      body.docFormUrl ?? '',
      body.heroEyebrow ?? '',
      body.heroSubtitle ?? '',
      body.heroDefaultTitle ?? '',
      body.seoAbout ?? '',
      body.seoHome ?? '',
      body.seoContact ?? '',
      body.seoProducts ?? '',
      body.seoNews ?? '',
      body.seoNewsDetail ?? ''
    )
  }
  return { ok: true }
})
