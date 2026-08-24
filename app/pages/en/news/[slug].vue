<script setup lang="ts">
// News detail (English)
const slug = useRoute().params.slug as string
</script>

<template>
  <NewsDetailPage :slug="slug" />
</template>
