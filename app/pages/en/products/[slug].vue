<script setup lang="ts">
// Product detail (English)
const slug = useRoute().params.slug as string
</script>

<template>
  <ProductDetailPage :slug="slug" />
</template>
