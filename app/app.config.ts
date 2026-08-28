// 应用级 UI 配置（Nuxt UI v4 设计系统语义色在此定义，见官方迁移文档：
// https://ui.nuxt.com/docs/getting-started/migration/v3 —— colors 已移入 app.config 的 ui.colors）
// 主色 cyan 贴合品牌科技感，中性色 slate。
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'cyan',
      neutral: 'slate'
    }
  }
})
