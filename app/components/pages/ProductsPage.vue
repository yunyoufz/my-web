<script setup lang="ts">
// 产品中心（中英共用）：桌面端左侧分类导航 + 计数；移动端横滑 chips + 空状态引导
import type { Category, Product } from '~/types'

const { t } = useSiteI18n()
const route = useRoute()
const { data: company } = await useCompany()

const { data: categories } = await useAsyncData('categories', () => $fetch<Category[]>('/api/categories'))
const { data: products } = await useAsyncData('all-products', () => $fetch<Product[]>('/api/products'))

const selected = ref(0) // 0 = 全部；其余为分类 id
const keyword = ref('')
const page = ref(1)
const PAGE_SIZE = 12

const list = computed(() => products.value || [])
const counts = computed<Record<number, number>>(() => {
  const m: Record<number, number> = {}
  list.value.forEach((p) => {
    m[p.categoryId] = (m[p.categoryId] || 0) + 1
  })
  return m
})
// 分类筛选（Nuxt UI UTabs items）
const tabItems = computed(() => [
  { value: 0, label: t.value.products.allProducts, badge: list.value.length },
  ...(categories.value || []).map((c) => ({ value: c.id, label: c.name, badge: counts.value[c.id] || 0 }))
])
// 分类过滤 + 关键词过滤（客户端执行，SSG 静态部署下无 /api 运行时，必须前端完成）
const filtered = computed(() => {
  let arr = selected.value === 0 ? list.value : list.value.filter((p) => p.categoryId === selected.value)
  const kw = keyword.value.trim().toLowerCase()
  if (kw) {
    arr = arr.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(kw) ||
        (p.spec || '').toLowerCase().includes(kw) ||
        (p.category || '').toLowerCase().includes(kw)
    )
  }
  return arr
})
// 分页切片
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))
const paged = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE
  return filtered.value.slice(start, start + PAGE_SIZE)
})

function selectCategory(id: number) {
  selected.value = id
  page.value = 1
}
watch([selected, keyword], () => {
  page.value = 1
})

usePageSeo({
  title: t.value.products.title,
  description: (company.value?.seoProducts as string) || '',
  canonicalPath: route.path
})
</script>

<template>
  <div class="pt-24 pb-20">
    <div class="max-w-7xl mx-auto px-6">
      <p class="section-eyebrow mb-3">{{ t.products.eyebrow }}</p>
      <h1 class="section-title mb-8">{{ t.products.title }}</h1>

      <div class="lg:grid lg:grid-cols-[auto_1fr] lg:gap-10">
        <!-- 桌面端：左侧分类导航（UTabs 垂直，吸顶） -->
        <aside class="hidden lg:block">
          <nav class="glass sticky top-24 p-3">
            <UTabs
              v-model="selected"
              :items="tabItems"
              orientation="vertical"
              :content="false"
              variant="pill"
              :ui="{
                list: 'gap-1 bg-transparent !rounded-xl',
                indicator: '!bg-primary-blue/80',
                trigger: 'data-[state=active]:!text-white data-[state=active]:!bg-primary-blue/10 w-full justify-between !rounded-lg'
              }"
            />
          </nav>
        </aside>

        <div class="min-w-0">
          <!-- 移动端：自定义横滑 chips（避免 UTabs 在窄屏下仅显示 badge 数字） -->
          <div class="lg:hidden mb-8 -mx-6 px-6 overflow-x-auto pb-1">
            <div class="flex gap-2">
              <button
                v-for="item in tabItems"
                :key="item.value"
                type="button"
                class="shrink-0 inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors"
                :class="
                  selected === item.value
                    ? 'bg-primary-blue text-white'
                    : 'bg-white/5 text-[#F5F8FF] hover:bg-white/10'
                "
                @click="selectCategory(Number(item.value))"
              >
                <span>{{ item.label }}</span>
                <span
                  class="rounded-md px-1.5 py-0.5 text-xs"
                  :class="selected === item.value ? 'bg-white/20' : 'bg-white/10 text-muted'"
                >
                  {{ item.badge }}
                </span>
              </button>
            </div>
          </div>

          <p class="text-sm text-muted mb-5">{{ t.products.totalCount(filtered.length) }}</p>

          <!-- 关键词搜索（客户端过滤，SSG 安全） -->
          <div class="mb-8">
            <UInput
              v-model="keyword"
              :placeholder="t.products.searchPlaceholder"
              icon="i-lucide-search"
              size="lg"
              class="w-full max-w-md"
            />
          </div>

          <div v-if="paged.length" class="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
            <ProductCard v-for="p in paged" :key="p.slug" :product="p" />
          </div>

          <!-- 分页器 -->
          <div v-if="totalPages > 1" class="mt-10 flex justify-center">
            <UPagination v-model:page="page" :total="filtered.length" :items-per-page="PAGE_SIZE" />
          </div>

          <!-- 空状态引导 -->
          <div v-if="!paged.length" class="glass py-20 px-6 flex flex-col items-center text-center">
            <UIcon name="i-lucide-package-open" class="w-12 h-12 text-muted/50 mb-4" />
            <h3 class="text-lg font-semibold mb-2">{{ t.products.emptyTitle }}</h3>
            <p class="text-sm text-muted mb-6">{{ t.products.emptyDesc }}</p>
            <UButton color="primary" @click="selectCategory(0)">{{ t.products.emptyCta }}</UButton>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
