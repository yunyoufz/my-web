<script setup lang="ts">
// 全站页脚：品牌简介 + 快速导航 + 联系方式（中英）
const { t, localePath } = useSiteI18n()
const { data: company } = await useCompany()

const links = computed(() => [
  { to: localePath('/'), label: t.value.nav.home },
  { to: localePath('/products'), label: t.value.nav.products },
  { to: localePath('/news'), label: t.value.nav.news },
  { to: localePath('/about'), label: t.value.nav.about },
  { to: localePath('/contact'), label: t.value.nav.contact }
])
</script>

<template>
  <footer class="border-t border-white/10 bg-ink-800/60 backdrop-blur-xl">
    <div class="max-w-7xl mx-auto px-6 py-12 grid md:grid-cols-3 gap-8 text-sm text-muted">
      <div>
        <div class="flex items-center gap-2 mb-4">
          <img src="/uploads/logo.png" alt="logo" class="h-8 w-8 rounded-lg" />
          <span class="text-white font-semibold">{{ company?.name || t.brand }}</span>
        </div>
        <p class="leading-relaxed">{{ (company?.intro || '').slice(0, 80) }}…</p>
      </div>
      <div>
        <h4 class="text-white font-semibold mb-4">{{ t.footer.links }}</h4>
        <ul class="space-y-2">
          <li v-for="l in links" :key="l.to">
            <NuxtLink :to="l.to" class="hover:text-primary-cyan transition-colors">{{ l.label }}</NuxtLink>
          </li>
        </ul>
      </div>
      <div>
        <h4 class="text-white font-semibold mb-4">{{ t.footer.contactTitle }}</h4>
        <p class="whitespace-pre-line leading-relaxed">{{ company?.contact }}</p>
        <p class="mt-3 leading-relaxed">{{ t.footer.address }}：{{ company?.address }}</p>
        <p v-if="company?.icp" class="mt-4 text-xs text-muted/60">
          <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener" class="hover:text-primary-cyan transition-colors">{{ company.icp }}</a>
        </p>
        <p class="text-xs text-muted/60">© {{ new Date().getFullYear() }} {{ company?.name || '绍兴柯桥运优纺织有限公司' }}</p>
      </div>
    </div>
  </footer>
</template>
