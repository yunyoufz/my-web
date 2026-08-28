<script setup lang="ts">
// 产品详情（中英共用）：多图画廊 + 规格信息 + 富文本详情 + 相关推荐（按分类接口取数）
import type { Product, ProductDetail } from '~/types'
import { ref, nextTick, watch, onMounted } from 'vue'

const props = defineProps<{ slug: string }>()
const { t, localePath } = useSiteI18n()
const route = useRoute()

const { data: product } = await useAsyncData(
  `product-${props.slug}`,
  () => $fetch<ProductDetail>(`/api/products/${props.slug}`)
)

if (!product.value) {
  throw createError({ statusCode: 404, statusMessage: 'product not found' })
}

// 图集：无图则不展示（不回退占位图）
const images = computed(() => product.value?.images || [])
const activeImage = ref(0)

// 相关推荐：直接用分类过滤接口，不再拉全量
const { data: related } = await useAsyncData(`related-${props.slug}`, () =>
  $fetch<Product[]>(`/api/products?categoryId=${product.value!.categoryId}`)
)
const relatedList = computed(() =>
  (related.value || []).filter((p) => p.slug !== props.slug).slice(0, 4)
)

const config = useRuntimeConfig()
const siteUrl = (config.public.siteUrl as string) || ''
const p = product.value!

// 富文本内的代码块：客户端用 Prism.js 重新语法高亮（离线打包，详见 app/utils/codeHighlight.ts）
const containerRef = ref<HTMLElement | null>(null)
async function highlightCode() {
  if (!import.meta.client || !containerRef.value) return
  const { highlightCodeBlocks } = await import('~/utils/codeHighlight')
  highlightCodeBlocks(containerRef.value)
}
onMounted(() => nextTick(highlightCode))
watch(() => product.value?.body, () => nextTick(highlightCode))

// 面包屑（Nuxt UI UBreadcrumb）
const breadcrumbItems = computed(() => [
  { to: localePath('/'), label: t.value.nav.home },
  { to: localePath('/products'), label: t.value.nav.products },
  { label: p.title }
])

// 多图画廊：主图用 UCarousel，缩略图点击滚动到对应图
const galleryRef = ref<any>(null)
function goImage(i: number) {
  const r = galleryRef.value
  const e = r?.emblaApi
  const api = e && e.value !== undefined && e.value !== null ? e.value : e
  api?.scrollTo(i)
}

usePageSeo({
  title: p.title,
  description: `${p.title} — ${p.spec}，${p.category}`,
  canonicalPath: route.path,
  ogImage: images.value[0] ? siteUrl + images.value[0] : undefined,
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.title,
      description: p.spec,
      image: images.value[0] ? siteUrl + images.value[0] : undefined,
      category: p.category,
      brand: { '@type': 'Brand', name: useSiteBrand().value }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: t.value.nav.home, item: siteUrl + localePath('/') },
        { '@type': 'ListItem', position: 2, name: t.value.nav.products, item: siteUrl + localePath('/products') },
        { '@type': 'ListItem', position: 3, name: p.title, item: siteUrl + route.path }
      ]
    }
  ]
})
</script>

<template>
  <div class="pt-24 pb-20">
    <div class="max-w-6xl mx-auto px-6">
      <UBreadcrumb :items="breadcrumbItems" class="mb-6 text-muted" />

      <div class="grid md:grid-cols-2 gap-10">
        <!-- 多图画廊（主图用 UCarousel 实现左右滑动） -->
        <div>
          <div class="rounded-2xl overflow-hidden border border-white/10">
            <UCarousel
              ref="galleryRef"
              :items="images"
              class="w-full"
              :ui="{ viewport: 'aspect-square overflow-hidden', container: 'flex h-full', item: 'shrink-0 basis-full h-full' }"
              :aria-label="product?.title"
              @select="activeImage = $event"
            >
              <template #default="{ item }">
                <img
                  :src="item"
                  :alt="product?.title"
                  class="w-full h-full object-cover"
                />
              </template>
            </UCarousel>
          </div>
          <div v-if="images.length > 1" class="flex gap-2 mt-3 overflow-x-auto pb-1">
            <button
              v-for="(img, i) in images"
              :key="i"
              class="shrink-0 rounded-lg overflow-hidden border-2 transition"
              :class="i === activeImage ? 'border-primary-cyan' : 'border-transparent opacity-70 hover:opacity-100'"
              :aria-label="`image ${i + 1}`"
              @click="goImage(i)"
            >
              <img :src="img" :alt="`${product?.title} ${i + 1}`" loading="lazy" decoding="async" class="h-20 w-20 object-cover" />
            </button>
          </div>
        </div>

        <div>
          <h1 class="text-3xl font-bold mb-3">{{ product?.title }}</h1>
          <div class="flex flex-wrap gap-3 mb-6">
            <UBadge color="primary" variant="soft" size="sm">{{ product?.category }}</UBadge>
          </div>
          <dl class="space-y-3 text-sm">
            <div class="flex gap-3"><dt class="text-muted w-20 shrink-0">{{ t.products.spec }}</dt><dd>{{ product?.spec }}</dd></div>
            <div class="flex gap-3">
              <dt class="text-muted w-20 shrink-0">{{ t.products.priceRange }}</dt>
              <dd class="text-primary-teal">{{ product?.priceRange }}</dd>
            </div>
          </dl>
          <NuxtLink
            :to="localePath('/contact')"
            class="btn-primary mt-8 text-sm"
          >
            {{ t.common.contactUs }}
          </NuxtLink>
        </div>
      </div>

      <!-- 富文本详情 -->
      <article class="glass p-8 mt-12 max-w-none">
        <div class="w-e-text-container" ref="containerRef">
          <div data-slate-editor v-html="product?.body"></div>
        </div>
      </article>

      <!-- 相关推荐 -->
      <section v-if="relatedList.length" class="mt-16">
        <h2 class="section-title text-xl mb-6">{{ t.products.related }}</h2>
        <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <ProductCard v-for="rp in relatedList" :key="rp.slug" :product="rp" />
        </div>
      </section>
    </div>
  </div>
</template>
