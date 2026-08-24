<script setup lang="ts">
// 产品卡片（中英共用，链接带语言前缀）
import type { Product } from '~/types'

defineProps<{ product: Product }>()
const { localePath } = useSiteI18n()
</script>

<template>
  <UCard
    :as="NuxtLink"
    :to="localePath(`/products/${product.slug}`)"
    class="group hover:-translate-y-1.5 hover:shadow-glow transition-all duration-300"
    :ui="{ root: '!p-0 glass overflow-hidden block', body: 'p-0' }"
  >
    <div class="relative aspect-[4/3] overflow-hidden bg-ink-800">
      <img
        :src="product.images?.[0] || '/uploads/home/company_img1.jpg'"
        :alt="product.title"
        loading="lazy"
        decoding="async"
        class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
      />
      <div class="absolute inset-0 bg-linear-to-t from-ink-900/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <UBadge color="primary" size="sm" class="absolute top-3 left-3 !bg-primary-blue/80 !text-white">
        {{ product.category }}
      </UBadge>
    </div>
    <div class="p-5">
      <h3 class="font-semibold text-lg group-hover:text-primary-cyan transition-colors">
        {{ product.title }}
      </h3>
      <p class="text-sm text-muted mt-1 line-clamp-1">{{ product.spec }}</p>
      <p class="text-sm text-primary-teal mt-3 font-medium">{{ product.priceRange }}</p>
    </div>
  </UCard>
</template>
