<script setup lang="ts">
// 新闻详情（中文）
const slug = useRoute().params.slug as string
</script>

<template>
  <NewsDetailPage :slug="slug" />
</template>
