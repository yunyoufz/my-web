<script setup lang="ts">
// 关于我们（中英共用）：简介 + 发展历程时间线 + 资质证书 + 联系方式 + 地图
import type { SiteAsset } from '~/types'

const { t, localePath } = useSiteI18n()
const route = useRoute()

const { data: company } = await useCompany()
const { data: qualifications } = await useAsyncData('qualifications', () =>
  $fetch<SiteAsset[]>('/api/assets?type=qualification')
)

// 资质证书放大查看：nuxt-easy-lightbox
// imgs 传对象数组（带标题），点击缩略图设 index 并打开
const lightboxVisible = ref(false)
const lightboxIndex = ref(0)
const lightboxImgs = computed(() =>
  (qualifications.value || []).map((q) => ({ src: q.image, title: q.name }))
)
function openLightbox(i: number) {
  lightboxIndex.value = i
  lightboxVisible.value = true
}

// 发展历程：从后台 company_info.milestones 读取（后台可编辑），不再前端写死
const timelineItems = computed(() =>
  (company.value?.milestones || []).map((m) => ({ title: m.year, description: m.text, icon: 'i-lucide-circle' }))
)

usePageSeo({
  title: t.value.about.title,
  description: (company.value?.seoAbout as string) || '',
  canonicalPath: route.path
})
</script>

<template>
  <div class="pt-24 pb-20">
    <div class="max-w-7xl mx-auto px-6">
      <p class="section-eyebrow mb-3">{{ t.about.eyebrow }}</p>
      <h1 class="section-title mb-10">{{ t.about.title }}</h1>

      <section class="grid items-center mb-20" :class="company?.aboutImage ? 'md:grid-cols-2 gap-12' : ''">
        <div>
          <h2 class="text-2xl font-semibold mb-4">{{ company?.name }}</h2>
          <p class="text-muted leading-relaxed">{{ company?.intro }}</p>
        </div>
        <img
          v-if="company?.aboutImage"
          :src="company.aboutImage"
          class="w-full aspect-[16/9] rounded-2xl border border-white/10 object-cover"
          :alt="company?.name || 'company'"
          loading="lazy"
          decoding="async"
        />
      </section>

      <!-- 发展历程：UTimeline 时间线 -->
      <section class="mb-20">
        <h2 class="section-title text-xl mb-10">{{ t.about.milestonesTitle }}</h2>
        <UTimeline
          :items="timelineItems"
          color="primary"
          :ui="{ indicator: '!border-primary-cyan !bg-ink-900', separator: 'bg-gradient-to-b from-primary-cyan/50 via-white/10 to-transparent' }"
        >
          <template #wrapper="{ item }">
            <div class="glass p-5">
              <p class="text-2xl font-bold text-primary-cyan mb-1">{{ item.title }}</p>
              <p class="text-sm text-muted leading-relaxed">{{ item.description }}</p>
            </div>
          </template>
        </UTimeline>
      </section>

      <!-- 资质证书 -->
      <section v-if="qualifications?.length" class="mb-20">
        <h2 class="section-title text-xl mb-8">{{ t.about.qualificationsTitle }}</h2>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-6">
          <button
            v-for="(q, i) in qualifications"
            :key="q.id"
            type="button"
            class="glass overflow-hidden group hover:-translate-y-1 hover:shadow-glow transition text-left cursor-pointer"
            @click="openLightbox(i)"
          >
            <div class="aspect-[3/4] overflow-hidden bg-ink-800">
              <img
                :src="q.image"
                :alt="q.name"
                loading="lazy"
                decoding="async"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <p class="p-3 text-sm text-center text-muted truncate">{{ q.name }}</p>
          </button>
        </div>
      </section>

      <!-- 资质证书放大查看：nuxt-easy-lightbox（客户端渲染，自带缩放/拖拽/旋转/切换） -->
      <ClientOnly>
        <VueEasyLightbox
          :visible="lightboxVisible"
          :imgs="lightboxImgs"
          :index="lightboxIndex"
          @hide="lightboxVisible = false"
        />
      </ClientOnly>

      <!-- 联系方式 -->
      <section class="glass p-8">
        <h2 class="section-title text-xl mb-6">{{ t.about.contactTitle }}</h2>
        <div class="grid md:grid-cols-2 gap-8 text-muted">
          <div>
            <p class="whitespace-pre-line leading-relaxed">{{ company?.contact }}</p>
          </div>
          <div>
            <p class="mb-2"><span class="text-white">{{ t.about.address }}：</span>{{ company?.address }}</p>
            <div class="mt-4">
              <BaiduMap :height="'18rem'" :title="company?.name || ''" />
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
