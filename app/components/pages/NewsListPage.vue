<script setup lang="ts">
// 新闻资讯列表（中英共用）
import type { NewsItem } from '~/types'

const { t, locale, localePath } = useSiteI18n()
const route = useRoute()

const { data: news } = await useAsyncData('news-list', () => $fetch<NewsItem[]>('/api/news'))

usePageSeo({
  title: t.value.news.title,
  description:
    locale.value === 'en'
      ? 'Company news and updates from Yunyou Textile — exhibitions, new fabric series and supply chain insights.'
      : '运优纺织新闻资讯：公司动态、行业展会、新品面料发布与供应链洞察。',
  canonicalPath: route.path
})
</script>

<template>
  <div class="pt-24 pb-20">
    <div class="max-w-7xl mx-auto px-6">
      <p class="section-eyebrow mb-3">{{ t.news.eyebrow }}</p>
      <h1 class="section-title mb-10">{{ t.news.title }}</h1>

      <div v-if="news?.length" class="grid md:grid-cols-3 gap-6">
        <NuxtLink
          v-for="n in news"
          :key="n.slug"
          :to="localePath(`/news/${n.slug}`)"
          class="glass overflow-hidden group hover:-translate-y-1.5 hover:shadow-glow transition-all duration-300"
        >
          <div class="aspect-[16/9] overflow-hidden bg-ink-800">
            <img
              v-if="n.cover"
              :src="n.cover"
              :alt="n.title"
              loading="lazy"
              decoding="async"
              class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
            <div v-else class="w-full h-full flex items-center justify-center">
              <UIcon name="i-lucide-newspaper" class="w-10 h-10 text-muted/40" />
            </div>
          </div>
          <div class="p-5">
            <p class="text-xs text-muted/70">{{ (n.createdAt || '').slice(0, 10) }}</p>
            <h3 class="font-semibold mt-1 group-hover:text-primary-cyan transition-colors line-clamp-2">{{ n.title }}</h3>
            <p class="text-sm text-muted mt-2 line-clamp-2">{{ n.summary }}</p>
          </div>
        </NuxtLink>
      </div>

      <p v-else class="text-muted text-center py-20">{{ t.news.empty }}</p>
    </div>
  </div>
</template>
