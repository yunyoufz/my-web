<script setup lang="ts">
// 产品详情（中文）
const slug = useRoute().params.slug as string
</script>

<template>
  <ProductDetailPage :slug="slug" />
</template>
