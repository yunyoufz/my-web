<script setup lang="ts">
const route = useRoute()
const slug = route.params.slug as string

const { data: product } = await useAsyncData(`product-${slug}`, () =>
  $fetch(`/api/products/${slug}`)
)

if (!product.value) {
  throw createError({ statusCode: 404, statusMessage: 'product not found' })
}

// 相关推荐（同类目，取前 4 条）
const { data: related } = await useAsyncData(`related-${slug}`, () => $fetch('/api/products'))
const relatedList = computed(() =>
  (related.value || []).filter((p: any) => p.categoryId === product.value?.categoryId && p.slug !== slug).slice(0, 4)
)

useHead({ title: product.value?.title })
</script>

<template>
  <div class="pt-24 pb-20">
    <div class="max-w-6xl mx-auto px-6">
      <nav class="text-sm text-muted mb-6">
        <NuxtLink to="/products" class="hover:text-primary-cyan">产品中心</NuxtLink>
        <span class="mx-2">/</span>
        <span class="text-white">{{ product?.category }}</span>
      </nav>

      <div class="grid md:grid-cols-2 gap-10">
        <div class="rounded-2xl overflow-hidden border border-white/10">
          <img :src="product?.images?.[0] || '/uploads/home/company_img1.jpg'" class="w-full aspect-square object-cover" alt="" />
        </div>
        <div>
          <h1 class="text-3xl font-bold mb-3">{{ product?.title }}</h1>
          <div class="flex flex-wrap gap-3 mb-6">
            <span class="text-xs px-3 py-1 rounded-md bg-white/10 text-muted">{{ product?.category }}</span>
          </div>
          <dl class="space-y-3 text-sm">
            <div class="flex gap-3"><dt class="text-muted w-20">规格</dt><dd>{{ product?.spec }}</dd></div>
            <div class="flex gap-3"><dt class="text-muted w-20">价格区间</dt><dd class="text-primary-teal">{{ product?.priceRange }}</dd></div>
          </dl>
        </div>
      </div>

      <!-- 富文本详情 -->
      <article class="glass p-8 mt-12 prose prose-invert max-w-none" v-html="product?.body"></article>

      <!-- 相关推荐 -->
      <section v-if="relatedList.length" class="mt-16">
        <h2 class="section-title text-xl mb-6">相关推荐</h2>
        <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <ProductCard v-for="p in relatedList" :key="p.slug" :product="p" />
        </div>
      </section>
    </div>
  </div>
</template>
