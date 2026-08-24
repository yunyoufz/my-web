// 轻量 i18n：仅界面文案双语（内容数据保持中文单语）
// 语言由路由决定：/en 前缀 = 英文，其余 = 中文

export type Locale = 'zh' | 'en'

export interface Dict {
  brand: string
  langSwitch: string
  nav: { home: string; products: string; news: string; about: string; contact: string; admin: string }
  common: { viewAll: string; learnMore: string; browseProducts: string; contactUs: string; all: string; backHome: string; viewDetail: string }
  hero: { eyebrow: string; subtitle: string; defaultTitle: string }
  home: {
    aboutEyebrow: string; aboutTitle: string
    productsEyebrow: string; productsTitle: string
    newsEyebrow: string; newsTitle: string
    advantagesTitle: string
    partnersEyebrow: string; partnersTitle: string
    advantages: { icon: string; title: string; desc: string }[]
  }
  products: {
    eyebrow: string; title: string; allProducts: string
    emptyTitle: string; emptyDesc: string; emptyCta: string
    related: string; spec: string; priceRange: string
    totalCount: (n: number) => string
  }
  news: { eyebrow: string; title: string; empty: string; backToList: string }
  about: {
    eyebrow: string; title: string; milestonesTitle: string; contactTitle: string
    qualificationsTitle: string; phone: string; email: string; address: string
  }
  contact: {
    eyebrow: string; title: string; infoTitle: string
    inquiryTitle: string; inquiryDesc: string; tencentBtn: string
    wechatTitle: string; wechatDesc: string
    phone: string; email: string; address: string
  }
  footer: { links: string; contactTitle: string; address: string }
  error: {
    notFoundTitle: string; notFoundDesc: string
    serverErrorTitle: string; serverErrorDesc: string; backHome: string
  }
}

export const zh: Dict = {
  brand: '运优纺织',
  langSwitch: 'EN',
  nav: { home: '首页', products: '产品中心', news: '新闻资讯', about: '关于我们', contact: '联系我们', admin: '后台管理' },
  common: { viewAll: '查看全部', learnMore: '了解更多', browseProducts: '浏览产品', contactUs: '联系我们', all: '全部', backHome: '返回首页', viewDetail: '查看详情' },
  hero: {
    eyebrow: 'YUNYOU TEXTILE · 柯桥轻纺城',
    subtitle: '面料 · 辅料 · 成品一站式供应，依托中国轻纺城产业集群，提供找样、代购、验布、跟单全流程服务。',
    defaultTitle: '全球纺织供应链服务商'
  },
  home: {
    aboutEyebrow: 'ABOUT US',
    aboutTitle: '立足轻纺城，服务全球纺织',
    productsEyebrow: 'PRODUCTS',
    productsTitle: '产品精选',
    newsEyebrow: 'NEWS',
    newsTitle: '最新动态',
    advantagesTitle: '核心优势',
    partnersEyebrow: 'PARTNERS',
    partnersTitle: '合作伙伴',
    advantages: [
      { icon: '🌐', title: '产业集群优势', desc: '依托中国轻纺城，年交易额超2000亿，货源充足、品类齐全。' },
      { icon: '🔍', title: '全流程服务', desc: '面料找样、代购、验布、跟单一站式，精准匹配需求。' },
      { icon: '🤝', title: '诚信共赢', desc: '订单担保交易，进出口资质，安全可靠。' },
      { icon: '🚚', title: '高效供应链', desc: '广州中大、盛泽等地采购网络，快速响应交付。' }
    ]
  },
  products: {
    eyebrow: 'PRODUCTS',
    title: '产品中心',
    allProducts: '全部产品',
    emptyTitle: '暂无该分类产品',
    emptyDesc: '试试查看其他分类，或浏览全部产品。',
    emptyCta: '查看全部产品',
    related: '相关推荐',
    spec: '规格',
    priceRange: '价格区间',
    searchPlaceholder: '搜索产品名称 / 规格…',
    totalCount: (n: number) => `共 ${n} 款产品`
  },
  news: { eyebrow: 'NEWS', title: '新闻资讯', empty: '暂无资讯', backToList: '返回列表' },
  about: {
    eyebrow: 'ABOUT US',
    title: '关于我们',
    milestonesTitle: '发展历程',
    contactTitle: '联系方式',
    qualificationsTitle: '资质证书',
    phone: '电话',
    email: '邮箱',
    address: '地址'
  },
  contact: {
    eyebrow: 'CONTACT US',
    title: '联系我们',
    infoTitle: '联系信息',
    inquiryTitle: '在线留言',
    inquiryDesc: '填写您的采购需求，我们会尽快与您取得联系。',
    tencentBtn: '填写需求',
    wechatTitle: '微信扫码',
    wechatDesc: '微信扫码提交需求，响应更快。',
    phone: '电话',
    email: '邮箱',
    address: '地址'
  },
  footer: { links: '快速导航', contactTitle: '联系方式', address: '地址' },
  error: {
    notFoundTitle: '页面不存在',
    notFoundDesc: '您访问的页面不存在或已被移动。',
    serverErrorTitle: '服务出错了',
    serverErrorDesc: '抱歉，页面加载出现异常，请稍后再试。',
    backHome: '返回首页'
  }
}

export const en: Dict = {
  brand: 'Yunyou Textile',
  langSwitch: '中文',
  nav: { home: 'Home', products: 'Products', news: 'News', about: 'About Us', contact: 'Contact', admin: 'Admin' },
  common: { viewAll: 'View All', learnMore: 'Learn More', browseProducts: 'Browse Products', contactUs: 'Contact Us', all: 'All', backHome: 'Back to Home', viewDetail: 'View Details' },
  hero: {
    eyebrow: 'YUNYOU TEXTILE · Keqiao Textile City',
    subtitle: 'One-stop supply of fabrics, accessories and finished textiles, powered by the China Textile City cluster — sampling, sourcing, inspection and follow-up.',
    defaultTitle: 'Global Textile Supply Chain Partner'
  },
  home: {
    aboutEyebrow: 'ABOUT US',
    aboutTitle: 'Rooted in Textile City, Serving the World',
    productsEyebrow: 'PRODUCTS',
    productsTitle: 'Featured Products',
    newsEyebrow: 'NEWS',
    newsTitle: 'Latest News',
    advantagesTitle: 'Core Strengths',
    partnersEyebrow: 'PARTNERS',
    partnersTitle: 'Trusted Partners',
    advantages: [
      { icon: '🌐', title: 'Industrial Cluster', desc: 'Based in China Textile City with 200B+ RMB annual trading volume — abundant supply across all categories.' },
      { icon: '🔍', title: 'Full-Process Service', desc: 'Sampling, sourcing, fabric inspection and order follow-up — one-stop service precisely matched to your needs.' },
      { icon: '🤝', title: 'Integrity & Win-Win', desc: 'Secured transactions and import/export qualifications — safe and reliable.' },
      { icon: '🚚', title: 'Efficient Supply Chain', desc: 'Sourcing networks in Guangzhou Zhongda, Shengze and beyond for fast response and delivery.' }
    ]
  },
  products: {
    eyebrow: 'PRODUCTS',
    title: 'Products',
    allProducts: 'All Products',
    emptyTitle: 'No products in this category',
    emptyDesc: 'Try another category or browse all products.',
    emptyCta: 'View All Products',
    related: 'Related Products',
    spec: 'Specification',
    priceRange: 'Price Range',
    searchPlaceholder: 'Search products / specs…',
    totalCount: (n: number) => `${n} products`
  },
  news: { eyebrow: 'NEWS', title: 'News', empty: 'No news yet', backToList: 'Back to List' },
  about: {
    eyebrow: 'ABOUT US',
    title: 'About Us',
    milestonesTitle: 'Milestones',
    contactTitle: 'Contact',
    qualificationsTitle: 'Certifications',
    phone: 'Phone',
    email: 'Email',
    address: 'Address'
  },
  contact: {
    eyebrow: 'CONTACT US',
    title: 'Contact Us',
    infoTitle: 'Contact Information',
    inquiryTitle: 'Online Inquiry',
    inquiryDesc: 'Tell us what you need and we will get back to you shortly.',
    tencentBtn: 'Submit Inquiry',
    wechatTitle: 'WeChat QR Code',
    wechatDesc: 'Scan the QR code to submit your inquiry via WeChat — faster response.',
    phone: 'Phone',
    email: 'Email',
    address: 'Address'
  },
  footer: { links: 'Quick Links', contactTitle: 'Contact', address: 'Address' },
  error: {
    notFoundTitle: 'Page Not Found',
    notFoundDesc: 'The page you are looking for does not exist or has been moved.',
    serverErrorTitle: 'Something Went Wrong',
    serverErrorDesc: 'Sorry, an unexpected error occurred. Please try again later.',
    backHome: 'Back to Home'
  }
}

export function dict(locale: Locale): Dict {
  return locale === 'en' ? en : zh
}
