<script setup lang="ts">
// 产品中心：分类筛选 + 列表
const { data: categories } = await useAsyncData('cat-tree', () => $fetch('/api/categories'))
const all = await useAsyncData('all-products', () => $fetch('/api/products'))
const selected = ref<number | null>(null)

// 一级分类：直接按所选分类 id 过滤
function childIds(catId: number): number[] {
  return [catId]
}

const filtered = computed(() => {
  const list = all.data.value || []
  if (selected.value === null) return list
  // 按分类 id 关联（含其子分类）过滤；产品 frontmatter 含 categoryId
  const ids = childIds(selected.value as number)
  return list.filter((p: any) => ids.includes(p.categoryId))
})
</script>

<template>
  <div class="pt-24 pb-20">
    <div class="max-w-7xl mx-auto px-6">
      <p class="section-eyebrow mb-3">PRODUCTS</p>
      <h1 class="section-title mb-8">产品中心</h1>

      <div class="mb-10">
        <CategoryFilter v-model="selected" :categories="categories || []" />
      </div>

      <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <ProductCard v-for="p in filtered" :key="p.slug" :product="p" />
      </div>

      <p v-if="!filtered.length" class="text-muted text-center py-20">暂无产品</p>
    </div>
  </div>
</template>
