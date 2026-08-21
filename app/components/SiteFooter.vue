<script setup lang="ts">
const { data: company } = await useAsyncData('footer-company', () => $fetch('/api/company'))
</script>

<template>
  <footer class="border-t border-white/10 bg-ink-800/60 backdrop-blur-xl">
    <div class="max-w-7xl mx-auto px-6 py-12 grid md:grid-cols-3 gap-8 text-sm text-muted">
      <div>
        <div class="flex items-center gap-2 mb-4">
          <img src="/uploads/logo.png" alt="logo" class="h-8 w-8 rounded-lg" />
          <span class="text-white font-semibold">运优纺织</span>
        </div>
        <p class="leading-relaxed">{{ company?.intro?.slice(0, 60) }}…</p>
      </div>
      <div>
        <h4 class="text-white font-semibold mb-4">联系方式</h4>
        <p class="whitespace-pre-line leading-relaxed">{{ company?.contact }}</p>
      </div>
      <div>
        <h4 class="text-white font-semibold mb-4">地址</h4>
        <p class="leading-relaxed">{{ company?.address }}</p>
        <p class="mt-4 text-xs text-muted/60">© {{ new Date().getFullYear() }} 绍兴柯桥运优纺织有限公司</p>
      </div>
    </div>
  </footer>
</template>
