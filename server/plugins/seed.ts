// 仅在 dev 启动时初始化种子数据（分类/轮播/企业信息/示例产品 + 产品 Markdown）
export default defineNitroPlugin((nitroApp) => {
  if (import.meta.dev) {
    import('../scripts/seed').then((m) => {
      m.runSeed().catch((e) => console.error('[seed] failed', e))
    })
  }
})
