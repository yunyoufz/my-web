import { getDb } from '../db/sqlite'
import { buildProductMarkdown, htmlToMarkdown } from '../utils/md'

// 仅 dev 初始化种子数据：分类 / 轮播 / 企业信息 / 示例产品
// 幂等：表已非空则跳过

// 产品分类体系：对齐旧版 products.html 的三维分类（材质/应用场景/特色专区）
// 每个二级分类对应 public/uploads/products/<key>/1-4.jpg 的真实素材
const CATEGORY_TREE: { name: string; children: { key: string; name: string }[] }[] = [
  {
    name: '按材质分类',
    children: [
      { key: 'mianzhi', name: '棉质布料' },
      { key: 'yama', name: '亚麻系列' },
      { key: 'dilun', name: '涤纶功能性面料' },
      { key: 'nilong', name: '尼龙科技布' }
    ]
  },
  {
    name: '按应用场景分类',
    children: [
      { key: 'nvzhuang', name: '女装流行面料' },
      { key: 'zhiye', name: '职业装专用面料' },
      { key: 'chuanglian', name: '窗帘系列' },
      { key: 'shafa', name: '沙发布艺' }
    ]
  },
  {
    name: '特色产品专区',
    children: [
      { key: 'huanbao', name: '可持续环保系列' },
      { key: 'gongneng', name: '功能性特种面料' }
    ]
  }
]

// 旧版 products.json 的产品数据（title/description/图片），用于生成真实产品记录
const PRODUCTS_DATA: Record<string, { title: string; description: string }[]> = {
  mianzhi: [
    { title: '天然质地', description: '精选优质棉纤维，天然环保，透气亲肤，适合制作高品质日常服饰' },
    { title: '现代简约', description: '简约设计风格，色泽纯净，质地柔软，适合现代都市生活方式' },
    { title: '亲肤系列', description: '特殊工艺处理，表面光滑细腻，贴身穿着舒适无刺激，呵护敏感肌肤' },
    { title: '时尚印花', description: '创新印花技术，图案时尚新颖，色彩持久鲜艳，引领潮流趋势' }
  ],
  yama: [
    { title: '天然原麻', description: '100%纯亚麻材质，天然纹理清晰，透气性极佳，具有天然抗菌特性' },
    { title: '简约素色', description: '简约素雅设计，色彩自然柔和，营造宁静舒适的居家氛围' },
    { title: '亲肤细腻', description: '精细打磨工艺，触感柔软顺滑，减少粗糙感，提升穿着舒适度' },
    { title: '时尚混纺', description: '亚麻棉混纺技术，兼具亚麻透气性与棉质柔软度，时尚实用兼备' }
  ],
  dilun: [
    { title: '防水透气', description: '高科技防水涂层，同时保持优良透气性，适合户外运动及恶劣天气穿着' },
    { title: '快干凉爽', description: '特殊纤维结构，快速导湿排汗，保持肌肤干爽，提升运动舒适体验' },
    { title: '抗皱耐磨', description: '高强度涤纶纤维，抗皱性能卓越，经久耐用，适合商务差旅需求' },
    { title: '防紫外线', description: 'UPF50+专业防晒标准，有效阻挡紫外线伤害，保护肌肤健康' }
  ],
  nilong: [
    { title: '高强耐磨', description: '高强度尼龙科技布，耐磨性能优异，适合户外装备及高强度使用场景' },
    { title: '轻便防水', description: '超轻量化设计，防水性能卓越，便于携带，是旅行装备的理想选择' },
    { title: '弹性舒适', description: '添加弹性纤维，活动自如不束缚，兼顾运动功能与日常舒适穿着感' },
    { title: '现代质感', description: '表面特殊处理，呈现现代质感光泽，兼具科技感与时尚外观设计' }
  ],
  nvzhuang: [
    { title: '柔美花卉', description: '精致花卉图案，色彩柔和浪漫，展现女性柔美气质，适合春夏时装设计' },
    { title: '优雅蕾丝', description: '精美蕾丝工艺，细腻镂空效果，增添奢华质感，适用于礼服和高端女装' },
    { title: '柔软针织', description: '优质针织面料，弹性良好贴身舒适，适合秋冬季节的温暖时尚穿搭' },
    { title: '飘逸雪纺', description: '轻薄飘逸质感，垂坠感优异，打造优雅灵动女式衬衫和裙装首选面料' }
  ],
  zhiye: [
    { title: '挺括西装', description: '精纺羊毛混纺，版型挺括有型，保持线条流畅，彰显专业商务形象' },
    { title: '抗皱舒适', description: '记忆纤维技术，抗皱免烫，整天保持整洁外观，提升职场穿着体验' },
    { title: '经典条纹', description: '经典条纹设计，色彩搭配专业稳重，适合商务衬衫和职业装制作' },
    { title: '质感格纹', description: '精致格纹图案，纹理清晰有层次，展现专业而不失时尚的职业魅力' }
  ],
  chuanglian: [
    { title: '奢华绒面', description: '高档绒面材质，厚重垂坠，遮光效果极佳，营造奢华私密的居家环境' },
    { title: '轻盈纱质', description: '透明纱质面料，轻盈飘逸，透光柔和不刺眼，打造浪漫温馨的空间氛围' },
    { title: '现代简约', description: '北欧极简风格，纯色设计干净利落，适合现代家居空间的装饰需求' },
    { title: '传统花纹', description: '经典传统图案，精美细腻工艺，重现古典美学，提升空间艺术价值' }
  ],
  shafa: [
    { title: '耐磨科技布', description: '高科技功能性面料，耐磨耐刮易清洁，适合家庭日常使用和高频场景' },
    { title: '柔软绒布', description: '优质绒布材质，触感柔软温暖，提供极致坐感体验，适合休闲家居' },
    { title: '防水防污', description: '纳米防护技术，防水防污易打理，保护沙发清洁，特别适合有孩家庭' },
    { title: '高档皮革感', description: '仿皮革质感设计，外观高档奢华，兼具皮革的美观和布艺的实用性能' }
  ],
  huanbao: [
    { title: '有机棉系列', description: '通过有机认证的棉花种植，无化学农药残留，环保健康，回归自然本质' },
    { title: '再生聚酯纤维', description: '采用回收塑料瓶再生制成，减少环境污染，实现资源循环利用的环保理念' },
    { title: '植物染色', description: '天然植物提取染料，无化学添加，色彩自然柔和，减少水体污染' },
    { title: '可生物降解', description: '创新生物基材料，使用后可自然降解，减少白色污染，践行环保责任' }
  ],
  gongneng: [
    { title: '防火阻燃', description: '经过特殊阻燃处理，遇火自熄不蔓延，提高安全性，适用于公共场所' },
    { title: '抗菌防臭', description: '内置银离子抗菌技术，有效抑制细菌滋生，保持织物清新，呵护健康' },
    { title: '温度调节', description: '智能温控纤维，根据环境温度自动调节，保持体感舒适，科技感十足' },
    { title: '高强度防撕裂', description: '超高强度纤维编织，抗撕裂性能卓越，适用于工业防护和特殊工作服' }
  ]
}

function seedCategories(db: any) {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM categories').get() as any).c
  if (count > 0) return
  const insertTop = db.prepare('INSERT INTO categories (parent_id, name, sort) VALUES (NULL, ?, ?)')
  const insertChild = db.prepare('INSERT INTO categories (parent_id, name, sort) VALUES (?, ?, ?)')
  CATEGORY_TREE.forEach((top, ti) => {
    insertTop.run(top.name, ti + 1)
    const topId = db.lastInsertId()
    top.children.forEach((c, ci) => insertChild.run(topId, c.name, ci + 1))
  })
  console.log('[seed] categories inserted')
}

function seedBanners(db: any) {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM banners').get() as any).c
  if (count > 0) return
  const insert = db.prepare('INSERT INTO banners (image, title, link, sort, status) VALUES (?, ?, ?, ?, ?)')
  insert.run('/uploads/home/banner_img1.jpeg', '全球纺织供应链服务商', '/products', 1, 1)
  insert.run('/uploads/home/banner_img2.jpeg', '柯桥轻纺城核心贸易商', '/about', 2, 1)
  insert.run('/uploads/home/banner_img3.png', '面料·辅料·成品一站式', '/products', 3, 1)
  console.log('[seed] banners inserted')
}

function seedCompany(db: any) {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM company_info').get() as any).c
  if (count > 0) return
  db.prepare(`INSERT INTO company_info (name, intro, contact, address, logo, stats, milestones) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    '绍兴柯桥运优纺织有限公司',
    '绍兴柯桥运优纺织有限公司成立于2013年7月，注册于浙江省绍兴市柯桥区，是一家专注纺织品贸易与进出口业务的有限责任公司。依托全球最大的纺织品集散中心——中国轻纺城，深耕纺织产业链，主营针纺织品、轻纺原料、家纺产品、服装辅料等品类，提供面料找样、代购、验布、跟单等全流程服务。',
    '电话：13735375088\n邮箱：61478241@qq.com\n微信：扫码联系（见联系我们页）',
    '浙江省绍兴市柯桥区华舍街道时代广场H座1801-2室',
    '/uploads/logo.png',
    JSON.stringify([
      { value: '2013', label: '成立年份' },
      { value: '2000亿+', label: '生态年交易额' },
      { value: '8大', label: '面料系列' },
      { value: '全球', label: '贸易网络' }
    ]),
    DEFAULT_MILESTONES
  )
  console.log('[seed] company_info inserted')
}

// 首页统计数字默认值（存量库迁移用）
export const DEFAULT_STATS = JSON.stringify([
  { value: '2013', label: '成立年份' },
  { value: '2000亿+', label: '生态年交易额' },
  { value: '8大', label: '面料系列' },
  { value: '全球', label: '贸易网络' }
])

// 企业发展历程默认值（存量库 / 迁移用，后台可编辑）
export const DEFAULT_MILESTONES = JSON.stringify([
  { year: '2013', text: '公司成立于绍兴柯桥，专注纺织品贸易与进出口。' },
  { year: '2016', text: '构建广州中大、盛泽采购网络，完善供应链体系。' },
  { year: '2020', text: '形成面料、辅料、成品三大品类一站式服务能力。' },
  { year: '至今', text: '持续整合轻纺城生态资源，深化产需对接。' }
])

const NEWS_SEEDS: { title: string; summary: string; content: string; created_at: string }[] = [
  {
    title: '公司全新官网正式上线',
    summary: '双语官网正式发布，支持中英文浏览，产品中心、新闻资讯、在线询盘全面升级，欢迎体验。',
    content: '<p>绍兴柯桥运优纺织有限公司全新官网正式上线。本次改版升级了产品中心浏览体验，新增中英双语支持与新闻资讯栏目，并提供腾讯文档在线询盘与微信扫码两种需求提交方式。</p><p>欢迎新老客户浏览体验，如有任何建议欢迎通过联系我们页面反馈。</p>',
    created_at: '2026-08-18 10:00:00'
  },
  {
    title: '2026春夏面料新品系列发布',
    summary: '新增可持续环保系列与功能性特种面料，涵盖再生聚酯纤维、植物染色等环保工艺，欢迎来样咨询。',
    content: '<p>公司2026春夏面料新品系列正式发布，重点推出可持续环保系列与功能性特种面料两大品类。</p><p>环保系列采用再生聚酯纤维与植物染色工艺，功能性系列涵盖防火阻燃、抗菌防臭、温度调节等特种面料，满足多元化采购需求。</p>',
    created_at: '2026-08-05 10:00:00'
  },
  {
    title: '亮相中国轻纺城秋季面料博览会',
    summary: '公司将携女装流行面料、职业装专用面料等八大系列参展，欢迎新老客户莅临洽谈。',
    content: '<p>公司确认参展中国轻纺城秋季面料博览会，展位将集中展示女装流行面料、职业装专用面料、窗帘系列、沙发布艺等八大系列产品。</p><p>展会期间提供现场找样与一对一采购对接服务，欢迎新老客户莅临洽谈。</p>',
    created_at: '2026-07-20 10:00:00'
  }
]

function seedNews(db: any) {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM news').get() as any).c
  if (count > 0) return
  const insert = db.prepare(
    `INSERT INTO news (title, slug, cover, summary, content_md, status, sort, created_at)
     VALUES (?, ?, '', ?, ?, 1, 0, ?)`
  )
  NEWS_SEEDS.forEach((n) => {
    const slug = `news-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    insert.run(n.title, slug, n.summary, htmlToMarkdown(n.content), n.created_at)
  })
  console.log('[seed] news inserted')
}

function seedProducts(db: any) {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM products').get() as any).c
  if (count > 0) return
  const insert = db.prepare(
    `INSERT INTO products (category_id, name, slug, spec, price_range, images, content_md, status, sort)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
  )
  // 遍历三维分类树 × 每类 4 个产品 → 共 44 个，图片指向 public/uploads/products/<key>/n.jpg
  CATEGORY_TREE.forEach((top) => {
    top.children.forEach((child) => {
      // 当前分类为扁平一级（无父级组），按分类名称直接查
      const cat = db
        .prepare('SELECT id, name FROM categories WHERE name = ?')
        .get(child.name) as any
      if (!cat) return
      const items = PRODUCTS_DATA[child.key] || []
      items.forEach((item, i) => {
        const slug = `${child.key}-${i + 1}`
        const img = `/uploads/products/${child.key}/${i + 1}.jpg`
        const images = JSON.stringify([img])
        const md = buildProductMarkdown(
          {
            title: item.title,
            slug,
            category: child.name,
            categoryId: cat.id,
            spec: '幅宽/克重详见详情，支持来样定制',
            priceRange: '面议',
            images: [img],
            status: 1,
            sort: i + 1
          },
          `<p>${item.description}</p><p>规格：幅宽/克重详见详情，支持来样定制</p><p>价格区间：面议</p>`
        )
        insert.run(cat.id, item.title, slug, '幅宽/克重详见详情，支持来样定制', '面议', images, md, i + 1)
      })
    })
  })
  console.log('[seed] products inserted')
}

export async function runSeed() {
  const db = await getDb()
  seedCategories(db)
  seedBanners(db)
  seedCompany(db)
  seedProducts(db)
  seedNews(db)
  console.log('[seed] done')
}

// 作为主入口（npx tsx）运行时自动执行
import { fileURLToPath } from 'node:url'
const _isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (_isMain) runSeed().catch((e) => { console.error(e); process.exit(1) })
