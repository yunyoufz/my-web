<script setup lang="ts">
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const { data: stats } = await useAsyncData('admin-stats', async () => {
  const [products, categories, banners] = await Promise.all([
    $fetch('/api/admin/products'),
    $fetch('/api/admin/categories'),
    $fetch('/api/admin/banners')
  ])
  const childCount = (categories as any[]).reduce((s, c) => s + (c.children?.length || 0), 0)
  return {
    products: (products as any[]).length,
    categories: (categories as any[]).length + childCount,
    banners: (banners as any[]).length
  }
})
</script>

<template>
  <div>
    <h1 class="text-2xl font-bold mb-8">仪表盘</h1>
    <div class="grid md:grid-cols-3 gap-6">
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
    </div>
    <p class="text-muted/60 text-sm mt-8">
      提示：内容修改后，请到「构建发布」页点击构建，生成纯静态文件后由运维部署。
    </p>
  </div>
</template>
