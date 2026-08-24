<script setup lang="ts">
// 首页（中英共用，语言由路由 /en 决定）：轮播 + 简介 + 产品精选 + 核心优势 + 最新动态 + 合作伙伴
import type { Banner, NewsItem, Product, SiteAsset } from '~/types'

const { t, locale, localePath } = useSiteI18n()
const route = useRoute()

const { data: banners } = await useAsyncData('banners', () => $fetch<Banner[]>('/api/banners'))
const { data: products } = await useAsyncData('home-products', async () => {
  const list = await $fetch<Product[]>('/api/products')
  // 仅上架产品，按 sort 排序
  const onSale = list.filter((p) => (p.status ?? 1) === 1).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
  // 优先返回后台勾选了「首页展示」的产品（最多 8 个）；未勾选任何则回退前 8 个
  const featured = onSale.filter((p) => Number(p.featured) === 1)
  return (featured.length ? featured : onSale).slice(0, 8)
})
const { data: company } = await useCompany()
const { data: news } = await useAsyncData('home-news', () => $fetch<NewsItem[]>('/api/news?limit=3'))
const { data: partners } = await useAsyncData('home-partners', () => $fetch<SiteAsset[]>('/api/assets?type=partner'))

// 首页统计数字：后台可配（company_info.stats），为空时回退默认
const DEFAULT_STATS = [
  { value: '2013', label: '成立年份' },
  { value: '2000亿+', label: '生态年交易额' },
  { value: '8大', label: '面料系列' },
  { value: '全球', label: '贸易网络' }
]
const stats = computed(() => {
  const s = (company.value?.stats || []).filter((x: any) => x && x.value)
  return s.length ? s : DEFAULT_STATS
})

// ===== 首页轮播（UCarousel）=====
const heroBanners = computed(() => banners.value || [])
const heroActive = ref(0)
const heroCarouselRef = ref<any>(null)

// UCarousel 通过 expose 暴露 emblaApi（可能是 ref 或已 unwrap 的 api，统一取到 api 实例）
function heroCarouselApi() {
  const r = heroCarouselRef.value
  if (!r) return null
  const e = r.emblaApi
  return e && e.value !== undefined && e.value !== null ? e.value : e
}
function heroGo(i: number) {
  heroCarouselApi()?.scrollTo(i)
}
function heroNext() {
  heroCarouselApi()?.scrollNext()
}
function heroPrev() {
  heroCarouselApi()?.scrollPrev()
}
// 悬停暂停 / 移出恢复（复用 UCarousel 暴露的 autoplay 插件）
function heroPause() {
  heroCarouselApi()?.plugins()?.autoplay?.stop()
}
function heroResume() {
  heroCarouselApi()?.plugins()?.autoplay?.play()
}

// 当前轮播的跳转链接：后台可配置 banner.link；未配置回退产品中心
const heroActiveLink = computed(() => {
  const link = (heroBanners.value[heroActive.value]?.link || '').trim()
  return link || localePath('/products')
})
const heroIsExternal = computed(() => /^https?:\/\//i.test(heroActiveLink.value))
const heroCtaText = computed(() => {
  const hasCustom = !!(heroBanners.value[heroActive.value]?.link || '').trim()
  return hasCustom ? t.value.common.viewDetail : t.value.common.browseProducts
})

const config = useRuntimeConfig()
const siteUrl = (config.public.siteUrl as string) || ''

usePageSeo({
  title:
    locale.value === 'en'
      ? 'Yunyou Textile — Global Textile Supply Chain Partner'
      : '绍兴柯桥运优纺织有限公司 — 全球纺织供应链服务商',
  description:
    locale.value === 'en'
      ? 'Yunyou Textile is a fabric trading and import-export company based in Keqiao, Shaoxing — one-stop supply of fabrics, accessories and finished textiles from China Textile City.'
      : '绍兴柯桥运优纺织有限公司，依托中国轻纺城，主营针纺织品、轻纺原料、家纺产品、服装辅料，提供面料找样、代购、验布、跟单全流程服务。',
  canonicalPath: route.path,
  titleOnly: true,
  ogImage: banners.value?.[0]?.image || '/uploads/logo.png',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: company.value?.name || '绍兴柯桥运优纺织有限公司',
      url: siteUrl,
      logo: siteUrl + (company.value?.logo || '/uploads/logo.png'),
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Shaoxing',
        addressRegion: 'Zhejiang',
        addressCountry: 'CN'
      }
    }
  ]
})
</script>

<template>
  <div>
    <!-- 首页轮播：UCarousel（fade + loop + autoplay + 触摸滑动） -->
    <section
      class="relative h-[78vh] min-h-[520px] overflow-hidden select-none"
      @mouseenter="heroPause"
      @mouseleave="heroResume"
    >
      <UCarousel
        ref="heroCarouselRef"
        v-if="heroBanners.length"
        :items="heroBanners"
        fade
        loop
        :autoplay="{ delay: 5000, stopOnInteraction: false }"
        class="absolute inset-0 h-full"
        :ui="{ viewport: 'h-full overflow-hidden', container: 'flex h-full', item: 'relative shrink-0 basis-full h-full' }"
        @select="heroActive = $event"
      >
        <template #default="{ item, index }">
          <div class="relative h-full">
            <img
              :src="item.image"
              :alt="item.title"
              class="w-full h-full object-cover"
              :loading="index === 0 ? 'eager' : 'lazy'"
              :fetchpriority="index === 0 ? 'high' : undefined"
              decoding="async"
            />
            <div class="absolute inset-0 bg-linear-to-r from-ink-900/90 via-ink-900/50 to-transparent" />
          </div>
        </template>
      </UCarousel>

      <!-- 文案层 -->
      <div class="relative z-10 max-w-7xl mx-auto px-6 h-full flex flex-col justify-center">
        <p class="section-eyebrow mb-4 animate-float-slow">{{ t.hero.eyebrow }}</p>
        <Transition name="banner-fade" mode="out-in">
          <h1 :key="heroActive" class="text-4xl md:text-6xl font-bold max-w-2xl leading-tight">
            {{ heroBanners[heroActive]?.title || t.hero.defaultTitle }}
          </h1>
        </Transition>
        <p class="mt-6 max-w-xl text-muted text-lg">{{ t.hero.subtitle }}</p>
        <div class="mt-8 flex gap-4">
          <NuxtLink
            :key="heroActiveLink"
            :to="heroActiveLink"
            :target="heroIsExternal ? '_blank' : undefined"
            :rel="heroIsExternal ? 'noopener noreferrer' : undefined"
            class="btn-primary"
          >
            {{ heroCtaText }}
          </NuxtLink>
          <NuxtLink to="/about" class="px-6 py-3 rounded-xl border border-white/15 text-white hover:border-primary-cyan/50 transition">
            {{ t.common.learnMore }}
          </NuxtLink>
        </div>
      </div>

      <!-- 左右箭头 -->
      <UButton
        v-if="heroBanners.length > 1"
        icon="i-lucide-chevron-left"
        color="neutral"
        variant="outline"
        square
        class="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full glass !text-muted hover:!text-white bg-white/5 border-white/10 backdrop-blur-xl"
        aria-label="previous"
        @click="heroPrev"
      />
      <UButton
        v-if="heroBanners.length > 1"
        icon="i-lucide-chevron-right"
        color="neutral"
        variant="outline"
        square
        class="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full glass !text-muted hover:!text-white bg-white/5 border-white/10 backdrop-blur-xl"
        aria-label="next"
        @click="heroNext"
      />

      <!-- 指示点 -->
      <div v-if="heroBanners.length > 1" class="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex gap-2">
        <button
          v-for="(b, i) in heroBanners"
          :key="i"
          class="h-2.5 rounded-full transition-all"
          :class="i === heroActive ? 'bg-primary-cyan w-8' : 'bg-white/30 w-2.5'"
          :aria-label="`banner ${i + 1}`"
          @click="heroGo(i)"
        />
      </div>
    </section>

    <!-- 企业简介 -->
    <section class="max-w-7xl mx-auto px-6 py-20">
      <div class="grid md:grid-cols-2 gap-12 items-center">
        <div>
          <p class="section-eyebrow mb-3">{{ t.home.aboutEyebrow }}</p>
          <h2 class="section-title mb-6">{{ t.home.aboutTitle }}</h2>
          <p class="text-muted leading-relaxed mb-4">{{ company?.intro }}</p>
          <NuxtLink :to="localePath('/about')" class="text-primary-cyan hover:underline">
            {{ t.common.learnMore }} →
          </NuxtLink>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div v-for="(s, i) in stats" :key="i" class="glass p-6">
            <p class="text-3xl font-bold" :class="['text-primary-cyan', 'text-primary-teal', 'text-primary-blue', 'text-primary-cyan'][i % 4]">
              {{ s.value }}
            </p>
            <p class="text-sm text-muted mt-2">{{ s.label }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 产品精选 -->
    <section class="max-w-7xl mx-auto px-6 py-12">
      <div class="flex items-end justify-between mb-8">
        <div>
          <p class="section-eyebrow mb-3">{{ t.home.productsEyebrow }}</p>
          <h2 class="section-title">{{ t.home.productsTitle }}</h2>
        </div>
        <NuxtLink :to="localePath('/products')" class="text-primary-cyan hover:underline hidden md:block">
          {{ t.common.viewAll }} →
        </NuxtLink>
      </div>
      <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <ProductCard v-for="p in products" :key="p.slug" :product="p" />
      </div>
    </section>

    <!-- 核心优势 -->
    <section class="max-w-7xl mx-auto px-6 py-20">
      <h2 class="section-title text-center mb-12">{{ t.home.advantagesTitle }}</h2>
      <div class="grid md:grid-cols-4 gap-6">
        <div v-for="a in t.home.advantages" :key="a.title" class="glass p-6 hover:-translate-y-1 hover:shadow-glow transition">
          <div class="text-3xl mb-4">{{ a.icon }}</div>
          <h3 class="font-semibold text-lg mb-2">{{ a.title }}</h3>
          <p class="text-sm text-muted leading-relaxed">{{ a.desc }}</p>
        </div>
      </div>
    </section>

    <!-- 最新动态 -->
    <section v-if="news?.length" class="max-w-7xl mx-auto px-6 py-12">
      <div class="flex items-end justify-between mb-8">
        <div>
          <p class="section-eyebrow mb-3">{{ t.home.newsEyebrow }}</p>
          <h2 class="section-title">{{ t.home.newsTitle }}</h2>
        </div>
        <NuxtLink :to="localePath('/news')" class="text-primary-cyan hover:underline hidden md:block">
          {{ t.common.viewAll }} →
        </NuxtLink>
      </div>
      <div class="grid md:grid-cols-3 gap-6">
        <NuxtLink
          v-for="n in news"
          :key="n.slug"
          :to="localePath(`/news/${n.slug}`)"
          class="glass overflow-hidden group hover:-translate-y-1 hover:shadow-glow transition"
        >
          <div class="aspect-[16/9] overflow-hidden bg-ink-800">
            <img
              v-if="n.cover"
              :src="n.cover"
              :alt="n.title"
              loading="lazy"
              decoding="async"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div v-else class="w-full h-full flex items-center justify-center">
              <UIcon name="i-lucide-newspaper" class="w-10 h-10 text-muted/40" />
            </div>
          </div>
          <div class="p-5">
            <p class="text-xs text-muted/70">{{ (n.createdAt || '').slice(0, 10) }}</p>
            <h3 class="font-semibold mt-1 group-hover:text-primary-cyan transition-colors line-clamp-1">{{ n.title }}</h3>
            <p class="text-sm text-muted mt-2 line-clamp-2">{{ n.summary }}</p>
          </div>
        </NuxtLink>
      </div>
    </section>

    <!-- 合作伙伴 -->
    <section v-if="partners?.length" class="max-w-7xl mx-auto px-6 py-16">
      <div class="text-center mb-10">
        <p class="section-eyebrow mb-3">{{ t.home.partnersEyebrow }}</p>
        <h2 class="section-title">{{ t.home.partnersTitle }}</h2>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <component
          :is="p.link ? 'a' : 'div'"
          v-for="p in partners"
          :key="p.id"
          v-bind="p.link ? { href: p.link, target: '_blank', rel: 'noopener' } : {}"
          class="glass p-4 flex items-center justify-center hover:border-primary-cyan/40 transition"
        >
          <img
            :src="p.image"
            :alt="p.name"
            loading="lazy"
            decoding="async"
            class="max-h-14 object-contain grayscale opacity-70 hover:grayscale-0 hover:opacity-100 transition"
          />
        </component>
      </div>
    </section>
  </div>
</template>

<style scoped>
.banner-fade-enter-active,
.banner-fade-leave-active {
  transition: opacity 0.5s ease, transform 0.5s ease;
}
.banner-fade-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.banner-fade-leave-to {
  opacity: 0;
  transform: translateY(-12px);
}
</style>
