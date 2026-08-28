<script setup lang="ts">
// 全站导航：active 高亮 + 中英语言切换 + 移动端遮罩/锁滚动
import { useSiteBrand } from '~/composables/useSiteBrand'
const { t, localePath, langSwitchPath } = useSiteI18n()
const route = useRoute()
const isDev = import.meta.dev
const siteBrand = useSiteBrand()
const scrolled = ref(false)
const menuOpen = ref(false)
const { data: company } = await useCompany()

const links = computed(() => [
  { to: localePath('/'), label: t.value.nav.home, exact: true },
  { to: localePath('/products'), label: t.value.nav.products },
  { to: localePath('/news'), label: t.value.nav.news },
  { to: localePath('/about'), label: t.value.nav.about },
  { to: localePath('/contact'), label: t.value.nav.contact }
])

function isActive(to: string, exact?: boolean) {
  const p = route.path
  return exact ? p === to : p === to || p.startsWith(`${to}/`)
}

function onScroll() {
  scrolled.value = window.scrollY > 20
}
onMounted(() => window.addEventListener('scroll', onScroll))
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))

// 移动端菜单打开时锁定背景滚动
watch(menuOpen, (v) => {
  if (import.meta.client) document.body.style.overflow = v ? 'hidden' : ''
})
onBeforeUnmount(() => {
  if (import.meta.client) document.body.style.overflow = ''
})
</script>

<template>
  <header
    class="fixed top-0 inset-x-0 z-50 transition-colors duration-300 rounded-none border-b border-white/10"
    :class="scrolled || menuOpen ? 'glass' : 'bg-transparent'"
  >
    <nav class="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
      <NuxtLink :to="localePath('/')" class="flex items-center gap-2 group" @click="menuOpen = false">
        <img v-if="company?.logo" :src="company.logo" alt="logo" class="h-8 w-auto max-w-[140px] rounded-lg object-contain" />
        <span class="font-bold text-lg tracking-tight group-hover:text-primary-cyan transition-colors">
          {{ siteBrand }}
        </span>
      </NuxtLink>

      <!-- 桌面端导航 -->
      <div class="hidden md:flex items-center gap-7 text-base">
        <NuxtLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="relative after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:bg-primary-cyan after:transition-all transition-colors"
          :class="isActive(l.to, l.exact) ? 'text-white font-bold after:w-full' : 'text-white after:w-0 hover:after:w-full'"
        >
          {{ l.label }}
        </NuxtLink>

        <!-- 语言切换 -->
        <NuxtLink
          :to="langSwitchPath"
          class="text-xs px-2.5 py-1 rounded-md border border-white/15 text-muted hover:text-white hover:border-primary-cyan/50 transition"
          :aria-label="t.langSwitch"
        >
          {{ t.langSwitch }}
        </NuxtLink>

        <NuxtLink
          v-if="isDev"
          to="/admin"
          class="text-xs px-3 py-1.5 rounded-lg border border-white/15 text-muted hover:text-white hover:border-primary-cyan/50 transition"
        >
          {{ t.nav.admin }}
        </NuxtLink>
      </div>

      <!-- 移动端：语言切换 + 汉堡按钮 -->
      <div class="md:hidden flex items-center gap-3">
        <NuxtLink
          :to="langSwitchPath"
          class="text-xs px-2.5 py-1 rounded-md border border-white/15 text-muted"
          @click="menuOpen = false"
        >
          {{ t.langSwitch }}
        </NuxtLink>
        <button
          class="flex flex-col justify-center items-center w-10 h-10 gap-1.5"
          aria-label="menu"
          @click="menuOpen = !menuOpen"
        >
          <span class="w-6 h-0.5 bg-white transition-all" :class="menuOpen ? 'rotate-45 translate-y-2' : ''" />
          <span class="w-6 h-0.5 bg-white transition-all" :class="menuOpen ? 'opacity-0' : ''" />
          <span class="w-6 h-0.5 bg-white transition-all" :class="menuOpen ? '-rotate-45 -translate-y-2' : ''" />
        </button>
      </div>
    </nav>

    <!-- 移动端遮罩（点击关闭 + 挡住背景交互） -->
    <div
      v-if="menuOpen"
      class="md:hidden fixed inset-0 top-16 bg-ink-900/70 backdrop-blur-sm z-[-1]"
      @click="menuOpen = false"
    />

    <!-- 移动端下拉菜单 -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      leave-active-class="transition duration-150 ease-in"
      enter-from-class="opacity-0 -translate-y-2"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div v-if="menuOpen" class="md:hidden glass border-t border-white/10 rounded-none px-6 py-4 space-y-1 text-base max-h-[calc(100vh-4rem)] overflow-y-auto">
        <NuxtLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="block py-3 transition-colors"
          :class="isActive(l.to, l.exact) ? 'text-primary-cyan' : 'text-muted hover:text-white'"
          @click="menuOpen = false"
        >
          {{ l.label }}
        </NuxtLink>
        <NuxtLink
          v-if="isDev"
          to="/admin"
          class="block py-3 text-primary-cyan"
          @click="menuOpen = false"
        >
          {{ t.nav.admin }}
        </NuxtLink>
      </div>
    </Transition>
  </header>
</template>
