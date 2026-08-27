// 一次性回填脚本：把原先写死在前端的「内容/SEO/品牌」默认值写入 company_info，
// 使前端改为纯读取、零硬编码后仍展示相同内容。
// 幂等：只填空列（NULL / 空串 / '[]'），已存在的后台值原样保留。
// 运行：node scripts/seed-company.mjs  （在项目根目录执行）

import initSqlJs from 'sql.js'
import { join } from 'node:path'
import { existsSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'

const DB_PATH = join(process.cwd(), '.data', 'site.sqlite')
const BAK_PATH = join(process.cwd(), '.data', 'site.sqlite.bak')

const SQL = await initSqlJs({ locateFile: (f) => join(process.cwd(), 'node_modules', 'sql.js', 'dist', f) })

if (!existsSync(DB_PATH)) {
  console.error('未找到数据库文件：', DB_PATH, '\n请先启动一次项目以生成 .data/site.sqlite（server/db/sqlite.ts 会在首次运行时落盘）。')
  process.exit(1)
}

// 备份一次（不覆盖用户首次备份）
let dbFile = readFileSync(DB_PATH)
if (!existsSync(BAK_PATH)) {
  copyFileSync(DB_PATH, BAK_PATH)
  console.log('已备份数据库 ->', BAK_PATH)
} else {
  console.log('检测到已有备份，复用之（不覆盖）')
}
const db = new SQL.Database(dbFile)

function exec(sql) { db.run(sql) }
function all(sql, params = []) { const s = db.prepare(sql); s.bind(params); const r = []; while (s.step()) r.push(s.getAsObject()); s.free(); return r }

// 1) 确保字段存在（与 server/utils/companySchema.ts 的 COLUMNS 保持一致）
const COLUMNS = [
  'about_image', 'wechat_qr', 'doc_form_url',
  'hero_eyebrow', 'hero_subtitle', 'hero_default_title',
  'seo_about', 'seo_home', 'seo_contact', 'advantages',
  'seo_products', 'seo_news', 'seo_news_detail',
  'name', 'name_en', 'city', 'stats', 'milestones', 'icp', 'logo', 'intro', 'contact', 'address'
]
const cols = (all("PRAGMA table_info(company_info)").map((c) => c.name))
for (const c of COLUMNS) {
  if (!cols.includes(c)) {
    exec(`ALTER TABLE company_info ADD COLUMN ${c} TEXT`)
    console.log('新增列:', c)
  }
}

// 2) 待回填的默认值（即原前端写死的内容）
const DEFAULTS = {
  name: '绍兴柯桥运优纺织有限公司',
  name_en: 'Yunyou Textile',
  city: '绍兴市',
  address: '浙江省绍兴市柯桥区华舍街道时代广场H座1801-2室',
  stats: JSON.stringify([
    { value: '2013', label: '成立年份' },
    { value: '2000亿+', label: '生态年交易额' },
    { value: '8大', label: '面料系列' },
    { value: '全球', label: '贸易网络' }
  ]),
  advantages: JSON.stringify([
    { icon: '🌐', title: '产业集群优势', desc: '依托中国轻纺城，年交易额超2000亿，货源充足、品类齐全。' },
    { icon: '🔍', title: '全流程服务', desc: '面料找样、代购、验布、跟单一站式，精准匹配需求。' },
    { icon: '🤝', title: '诚信共赢', desc: '订单担保交易，进出口资质，安全可靠。' },
    { icon: '🚚', title: '高效供应链', desc: '广州中大、盛泽等地采购网络，快速响应交付。' }
  ]),
  hero_eyebrow: 'YUNYOU TEXTILE · 柯桥轻纺城',
  hero_subtitle: '面料 · 辅料 · 成品一站式供应，依托中国轻纺城产业集群，提供找样、代购、验布、跟单全流程服务。',
  hero_default_title: '全球纺织供应链服务商',
  seo_about: '绍兴柯桥运优纺织有限公司：成立于2013年，依托中国轻纺城，深耕纺织产业链，主营针纺织品、轻纺原料、家纺产品、服装辅料。',
  seo_home: '绍兴柯桥运优纺织有限公司，依托中国轻纺城，主营针纺织品、轻纺原料、家纺产品、服装辅料，提供面料找样、代购、验布、跟单全流程服务。',
  seo_contact: '联系绍兴柯桥运优纺织有限公司，获取面料找样、代购、验布、跟单全流程服务。欢迎垂询，电话/邮箱/微信详见页面。',
  seo_products: '运优纺织产品中心：棉质、亚麻、涤纶、尼龙等功能性面料，覆盖女装、职业装、窗帘、沙发布艺等应用场景，支持来样定制。',
  seo_news: '运优纺织新闻资讯：公司动态、行业展会、新品面料发布与供应链洞察。',
  seo_news_detail: '运优纺织新闻资讯。',
  doc_form_url: 'https://docs.qq.com/form/page/DQVJJSnJEVGttT2dN'
}

// 3) 逐列回填（仅填空列）
let filled = 0
const JSON_COLS = ['stats', 'advantages', 'milestones']
for (const [col, val] of Object.entries(DEFAULTS)) {
  let updated
  if (JSON_COLS.includes(col)) {
    updated = db.run(
      `UPDATE company_info SET ${col} = ? WHERE ${col} IS NULL OR TRIM(${col}) = '' OR TRIM(${col}) = '[]'`,
      [val]
    )
  } else {
    updated = db.run(
      `UPDATE company_info SET ${col} = ? WHERE ${col} IS NULL OR TRIM(${col}) = ''`,
      [val]
    )
  }
  if (updated.getChangeCount?.() > 0) {
    filled++
    console.log('回填列:', col)
  }
}

// 4) 若连一行都没有，插入默认行
const rows = all('SELECT COUNT(*) AS c FROM company_info')
if (!rows.length || rows[0].c === 0) {
  const colsList = Object.keys(DEFAULTS).join(', ')
  const ph = Object.keys(DEFAULTS).map(() => '?').join(', ')
  db.run(
    `INSERT INTO company_info (${colsList}) VALUES (${ph})`,
    Object.values(DEFAULTS)
  )
  console.log('company_info 为空，已插入默认行')
}

// 5) 落盘
writeFileSync(DB_PATH, Buffer.from(db.export()))
console.log(`\n完成：回填 ${filled} 个空列。前端现已可纯读取 company_info，不再写死内容。`)
