<script setup lang="ts">
interface Product {
  slug: string
  title: string
  category: string
  spec: string
  priceRange: string
  images: string[]
}
defineProps<{ product: Product }>()
</script>

<template>
  <NuxtLink
    :to="`/products/${product.slug}`"
    class="group glass overflow-hidden block hover:-translate-y-1.5 hover:shadow-glow transition-all duration-300"
  >
    <div class="relative aspect-[4/3] overflow-hidden">
      <img
        :src="product.images?.[0] || '/uploads/home/company_img1.jpg'"
        class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        alt=""
      />
      <div class="absolute inset-0 bg-linear-to-t from-ink-900/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <span class="absolute top-3 left-3 text-xs px-2 py-1 rounded-md bg-primary-blue/80 text-white">
        {{ product.category }}
      </span>
    </div>
    <div class="p-5">
      <h3 class="font-semibold text-lg group-hover:text-primary-cyan transition-colors">
        {{ product.title }}
      </h3>
      <p class="text-sm text-muted mt-1 line-clamp-1">{{ product.spec }}</p>
      <p class="text-sm text-primary-teal mt-3 font-medium">{{ product.priceRange }}</p>
    </div>
  </NuxtLink>
</template>
