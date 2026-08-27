<script setup lang="ts">
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const apiHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined
const { data: stats } = await useAsyncData('admin-stats', async () => {
  const [products, categories, banners, news, assets] = await Promise.all([
    $fetch('/api/admin/products', { headers: apiHeaders }),
    $fetch('/api/admin/categories', { headers: apiHeaders }),
    $fetch('/api/admin/banners', { headers: apiHeaders }),
    $fetch('/api/admin/news', { headers: apiHeaders }),
    $fetch('/api/admin/assets', { headers: apiHeaders })
  ])
  return {
    products: (products as any[]).length,
    categories: (categories as any[]).length,
    banners: (banners as any[]).length,
    news: (news as any[]).length,
    assets: (assets as any[]).length
  }
})
</script>

<template>
  <div class="p-8">
    <h1 class="text-2xl font-bold8">仪表盘</h1>
    <div class="grid md:grid-cols-3 lg:grid-cols-5 gap-6">
      <div class="glass p-6">
        <p class="text-3xl font-bold text-primary-cyan">{{ stats?.products }}</p>
        <p class="text-muted mt-2">产品总数</p>
      </div>
      <div class="glass p-6">
        <p class="text-3xl font-bold text-primary-teal">{{ stats?.categories }}</p>
        <p class="text-muted mt-2">分类总数</p>
      </div>
      <div class="glass p-6">
        <p class="text-3xl font-bold text-primary-blue">{{ stats?.banners }}</p>
        <p class="text-muted mt-2">轮播图</p>
      </div>
      <div class="glass p-6">
        <p class="text-3xl font-bold text-primary-cyan">{{ stats?.news }}</p>
        <p class="text-muted mt-2">新闻资讯</p>
      </div>
      <div class="glass p-6">
        <p class="text-3xl font-bold text-primary-teal">{{ stats?.assets }}</p>
        <p class="text-muted mt-2">资质与伙伴</p>
      </div>
    </div>
    <p class="text-muted/60 text-sm mt-8">
      提示：内容修改后，请到「构建发布」页点击构建，生成纯静态文件后由运维部署。
    </p>
  </div>
</template>
