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
    layouts: 'layouts',
    middleware: 'middleware',
    assets: 'assets'
  },

  // 组件按文件名直接引用（支持 components/pages/ 子目录，如 <HomePage/>）
  components: [{ path: '~/components', pathPrefix: false }],

  modules: [
    '@nuxt/ui',
    '@tailwindcss/vite',
    'nuxt-easy-lightbox'
  ],

  // Nuxt UI 主题：主色/中性色在 app.config.ts 的 ui.colors 配置（v4 设计系统语义色归 app.config）
  // fonts: false —— 禁用 @nuxt/fonts 的 Google Fonts 在线拉取，使用系统默认字体
  ui: {
    fonts: false
  },

  // Nuxt Icon：离线可用，且无需逐个登记图标
  // 关键根因：本项目 nitro preset='static'，@nuxt/icon 会把默认 provider 置为
  // "iconify"（走公网 api.iconify.design）。一旦 provider 不是 'server'，serverBundle
  // 会被整体禁用（dist/module.mjs 中 `provider !== "server" ? {disabled:true}`），
  // 于是所有图标都去公网拉取，网络不通时报 "[Icon] failed to load icon"。
  // 显式 provider:'server' 重新启用本地 serverBundle，SSR/SSG 阶段直接从已安装的
  // @iconify-json/lucide 内联 SVG —— 任意 i-lucide-* 图标（含后台/数据库驱动的）都能
  // 离线解析，彻底不再请求公网，也无需维护 clientBundle 图标清单。
  // 三条配合（关键修复）：
  //  1) provider:'server'  —— 启用 serverBundle 并注册 /api/_nuxt_icon 本地路由，
  //     数据库驱动的 i-lucide-*（a.icon/l.icon 等 SSR 阶段才确定的图标）走该路由解析。
  //  2) serverBundle.collections:['lucide'] —— 本地完整 lucide 集合，SSG 构建期内联进静态 HTML。
  //  3) clientBundle.scan:true —— 自动扫描 app/ 下所有 i-lucide-* 进客户端 bundle。
  //     SSR 渲染时 loadIcon 会先把 clientBundle 图标注入内存图标集（shared.js serverLoadIcon
  //     → initClientBundle），_getIcon 命中即短路，不再发起易在 dev 下失败的 server 端相对
  //     URL 请求，从而彻底消除 dev 控制台 "failed to load icon" 警告。完全自动，无需清单。
  icon: {
    provider: 'server',
    serverBundle: {
      // 整包 lucide 集合本地化，覆盖全部 i-lucide-* 用法（本项目只用 lucide）
      collections: ['lucide']
    },
    clientBundle: {
      scan: true
    }
  },

  css: [
    '~/assets/css/main.css',
    // WangEditor 官方编辑器 UI 与基础内容结构样式（p/h/blockquote/table/code）
    '@wangeditor/editor/dist/css/style.css',
    // 富文本公开展示覆盖：深色适配 + 官方 CSS 缺失的列表/缩进结构样式（须最后加载以覆盖生效）
    '~/assets/css/wangeditor-content.css'
  ],

  // 公开运行时配置：此处仅声明 key + 占位默认值，真实值由 .env.* 的 NUXT_PUBLIC_* 注入
  // （单一来源见 .env.example / .env.development / .env.production，不要在这里写死真实值）
  runtimeConfig: {
    public: {
      siteUrl: '',
      baiduMapAk: ''
    }
  },

  app: {
    head: {
      htmlAttrs: { class: 'dark' },
      title: '官网',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' }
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
