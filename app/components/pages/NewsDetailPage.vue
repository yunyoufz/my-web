<script setup lang="ts">
// 新闻详情（中英共用）
import type { NewsDetail } from '~/types'

const props = defineProps<{ slug: string }>()
const { t, localePath } = useSiteI18n()
const route = useRoute()

const { data: news } = await useAsyncData(`news-${props.slug}`, () =>
  $fetch<NewsDetail>(`/api/news/${props.slug}`)
)
const { data: company } = await useCompany()

if (!news.value) {
  throw createError({ statusCode: 404, statusMessage: 'news not found' })
}

const n = news.value!

// 面包屑（Nuxt UI UBreadcrumb）
const breadcrumbItems = computed(() => [
  { to: localePath('/'), label: t.value.nav.home },
  { to: localePath('/news'), label: t.value.nav.news },
  { label: n.title }
])

const config = useRuntimeConfig()
const siteUrl = (config.public.siteUrl as string) || ''

usePageSeo({
  title: n.title,
  description: n.summary || (company.value?.seoNewsDetail as string) || '',
  canonicalPath: route.path,
  ogImage: n.cover || undefined,
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: n.title,
      datePublished: n.createdAt,
      image: n.cover ? siteUrl + n.cover : undefined,
      author: { '@type': 'Organization', name: (company.value?.nameEn as string) || company.value?.name || '' }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: t.value.nav.home, item: siteUrl + localePath('/') },
        { '@type': 'ListItem', position: 2, name: t.value.nav.news, item: siteUrl + localePath('/news') },
        { '@type': 'ListItem', position: 3, name: n.title, item: siteUrl + route.path }
      ]
    }
  ]
})
</script>

<template>
  <div class="pt-24 pb-20">
    <div class="max-w-4xl mx-auto px-6">
      <UBreadcrumb :items="breadcrumbItems" class="mb-6 text-muted" />

      <article>
        <header class="mb-8">
          <h1 class="text-3xl font-bold leading-tight">{{ news?.title }}</h1>
          <p class="text-sm text-muted/70 mt-3">{{ (news?.createdAt || '').slice(0, 10) }}</p>
        </header>

        <img
          v-if="news?.cover"
          :src="news.cover"
          :alt="news.title"
          class="rounded-2xl border border-white/10 mb-8 w-full aspect-[16/9] object-cover"
          decoding="async"
        />

        <div class="glass p-8 max-w-none">
          <div class="w-e-text-container">
            <div data-slate-editor v-html="news?.body"></div>
          </div>
        </div>
      </article>

      <div class="mt-10 text-center">
        <NuxtLink :to="localePath('/news')" class="text-primary-cyan hover:underline">
          ← {{ t.news.backToList }}
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
