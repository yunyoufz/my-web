<script setup lang="ts">
// 首页：轮播 + 简介 + 产品精选 + 核心优势
const { data: banners } = await useAsyncData('home-banners', () => $fetch('/api/banners'))
const { data: products } = await useAsyncData('home-products', async () => {
  const list = await $fetch<any[]>('/api/products')
  return list.filter((p) => p.status === 1).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0)).slice(0, 8)
})
const { data: company } = await useAsyncData('home-company', () => $fetch('/api/company'))

const advantages = [
  { icon: '🌐', title: '产业集群优势', desc: '依托中国轻纺城，年交易额超2000亿，货源充足、品类齐全。' },
  { icon: '🔍', title: '全流程服务', desc: '面料找样、代购、验布、跟单一站式，精准匹配需求。' },
  { icon: '🤝', title: '诚信共赢', desc: '订单担保交易，进出口资质，安全可靠。' },
  { icon: '🚚', title: '高效供应链', desc: '广州中大、盛泽等地采购网络，快速响应交付。' }
]
</script>

<template>
  <div>
    <HeroBanner :banners="banners || []" />

    <!-- 企业简介 -->
    <section class="max-w-7xl mx-auto px-6 py-20">
      <div class="grid md:grid-cols-2 gap-12 items-center">
        <div>
          <p class="section-eyebrow mb-3">ABOUT US</p>
          <h2 class="section-title mb-6">立足轻纺城，服务全球纺织</h2>
          <p class="text-muted leading-relaxed mb-4">{{ company?.intro }}</p>
          <NuxtLink to="/about" class="text-primary-cyan hover:underline">了解更多 →</NuxtLink>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div class="glass p-6 animate-float-slow">
            <p class="text-3xl font-bold text-primary-cyan">2013</p>
            <p class="text-sm text-muted mt-2">成立年份</p>
          </div>
          <div class="glass p-6">
            <p class="text-3xl font-bold text-primary-teal">2000亿+</p>
            <p class="text-sm text-muted mt-2">生态年交易额</p>
          </div>
          <div class="glass p-6">
            <p class="text-3xl font-bold text-primary-blue">8大</p>
            <p class="text-sm text-muted mt-2">面料系列</p>
          </div>
          <div class="glass p-6 animate-float-slow">
            <p class="text-3xl font-bold text-primary-cyan">全球</p>
            <p class="text-sm text-muted mt-2">贸易网络</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 产品精选 -->
    <section class="max-w-7xl mx-auto px-6 py-12">
      <div class="flex items-end justify-between mb-8">
        <div>
          <p class="section-eyebrow mb-3">PRODUCTS</p>
          <h2 class="section-title">产品精选</h2>
        </div>
        <NuxtLink to="/products" class="text-primary-cyan hover:underline hidden md:block">查看全部 →</NuxtLink>
      </div>
      <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <ProductCard v-for="p in products" :key="p.slug" :product="p" />
      </div>
    </section>

    <!-- 核心优势 -->
    <section class="max-w-7xl mx-auto px-6 py-20">
      <h2 class="section-title text-center mb-12">核心优势</h2>
      <div class="grid md:grid-cols-4 gap-6">
        <div v-for="a in advantages" :key="a.title" class="glass p-6 hover:-translate-y-1 hover:shadow-glow transition">
          <div class="text-3xl mb-4">{{ a.icon }}</div>
          <h3 class="font-semibold text-lg mb-2">{{ a.title }}</h3>
          <p class="text-sm text-muted leading-relaxed">{{ a.desc }}</p>
        </div>
      </div>
    </section>
  </div>
</template>
