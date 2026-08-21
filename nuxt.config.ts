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

  css: [
    '~/assets/css/main.css'
  ],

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

  nitro: {
    preset: 'static',
    prerender: {
      routes: ['/', '/products', '/about'],
      ignore: ['/admin', '/admin/**']
    }
  }
})
