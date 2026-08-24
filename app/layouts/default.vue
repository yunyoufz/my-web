<script setup lang="ts">
// 全站默认布局：导航 + 页脚
</script>

<template>
  <div class="min-h-screen flex flex-col bg-grid-tech bg-[size:40px_40px]">
    <SiteNav />
    <main class="flex-1">
      <slot />
    </main>
    <SiteFooter />
    <BackTop />
  </div>
</template>
