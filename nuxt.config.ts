// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devtools: { enabled: true },

  // 固定开发端口，避免被占用时回退到 3001
  devServer: {
    port: 3000,
    host: 'localhost'
  },

  // 源码目录（Nuxt 4 官方默认结构：app/ 下放 pages/components/layouts/middleware/assets）
  srcDir: 'app',
  dir: {
    pages: 'pages',
    components: 'components',
    layouts: 'layouts',
    middleware: 'middleware',
    assets: 'assets'
  },

  // 组件按文件名直接引用（支持 components/pages/ 子目录，如 <HomePage/>）
  components: [{ path: '~/components', pathPrefix: false }],

  modules: [
    '@nuxt/ui',
    '@tailwindcss/vite'
  ],

  // Nuxt UI 主题：主色用 cyan（贴合品牌科技感），中性色用 slate
  // fonts: false —— 禁用 @nuxt/fonts 的 Google Fonts 在线拉取，使用系统默认字体
  ui: {
    colors: {
      primary: 'cyan',
      neutral: 'slate'
    },
    fonts: false
  },

  // Nuxt Icon：服务端 bundle 打进本地 lucide 集合（SSR 渲染用）
  icon: {
    serverBundle: {
      collections: ['lucide']
    },
    // 客户端 bundle：显式列出运行时动态使用/漏扫的图标，
    // 构建期直接从本地 @iconify-json/lucide 打包，客户端不再请求 api.iconify.design
    //（否则 @iconify/vue 会走公网 API 拉取，网络不通时产生 "[Icon] failed to load icon" 警告）
    clientBundle: {
      icons: [
        'lucide:newspaper',
        'lucide:phone',
        'lucide:mail',
        'lucide:message-circle',
        'lucide:map-pin',
        'lucide:file-text',
        'lucide:info'
      ]
    }
  },

  css: [
    '~/assets/css/main.css'
  ],

  // 站点域名（SEO canonical / og / sitemap 用，部署前请改为真实域名）
  runtimeConfig: {
    public: {
      siteUrl: 'https://www.yunyou-textile.com'
    }
  },

  app: {
    head: {
      htmlAttrs: { class: 'dark' },
      title: '绍兴柯桥运优纺织有限公司',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: '绍兴柯桥运优纺织有限公司 —— 专业纺织面料供应' }
      ],
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }]
    }
  },

  // 双构建说明：
  //  - 官网 SSG：保持 preset:'static'，`pnpm generate` → .output/public（部署到 nginx 静态根）
  //  - 管理后端：用 `NITRO_PRESET=node-server pnpm build` 生成 node 服务，运行 /api 与 /admin
  // prerender.ignore 保证 /admin 不进入 SSG 静态产物（后台仅由 node 后端托管）
  nitro: {
    preset: 'static',
    prerender: {
      routes: [
        '/',
        '/products',
        '/about',
        '/contact',
        '/news',
        '/en',
        '/en/products',
        '/en/about',
        '/en/contact',
        '/en/news',
        '/sitemap.xml',
        '/robots.txt'
      ],
      ignore: ['/admin', '/admin/**']
    }
  },

  hooks: {
    // 构建期从 DB 注入产品/新闻详情预渲染路由（中英双语），失败则回退爬虫发现
    'nitro:init': async (nitro: any) => {
      try {
        const { getDb } = await import('./server/db/sqlite')
        const db = await getDb()
        const products = db.prepare('SELECT slug FROM products WHERE status = 1').all() as any[]
        const news = db.prepare('SELECT slug FROM news WHERE status = 1').all() as any[]
        const routes: string[] = []
        for (const p of products) routes.push(`/products/${p.slug}`, `/en/products/${p.slug}`)
        for (const n of news) routes.push(`/news/${n.slug}`, `/en/news/${n.slug}`)
        nitro.options.prerender.routes.push(...routes)
      } catch (err) {
        console.warn('[prerender] DB 路由注入失败，回退爬虫发现:', (err as Error).message)
      }
    }
  }
})
