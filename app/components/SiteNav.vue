<script setup lang="ts">
const links = [
  { to: '/', label: '首页' },
  { to: '/products', label: '产品中心' },
  { to: '/about', label: '关于我们' }
]
const isDev = import.meta.dev
const scrolled = ref(false)
const menuOpen = ref(false)

function onScroll() {
  scrolled.value = window.scrollY > 20
}
onMounted(() => window.addEventListener('scroll', onScroll))
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <header
    class="fixed top-0 inset-x-0 z-50 transition-all duration-300"
    :class="scrolled ? 'glass border-b border-white/10' : 'bg-transparent'"
  >
    <nav class="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
      <NuxtLink to="/" class="flex items-center gap-2 group" @click="menuOpen = false">
        <img src="/uploads/logo.png" alt="logo" class="h-9 w-9 rounded-lg object-cover" />
        <span class="font-bold text-lg tracking-tight group-hover:text-primary-cyan transition-colors">
          运优纺织
        </span>
      </NuxtLink>

      <!-- 桌面端导航 -->
      <div class="hidden md:flex items-center gap-8 text-sm">
        <NuxtLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="text-muted hover:text-white transition-colors relative after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-primary-cyan after:transition-all hover:after:w-full"
        >
          {{ l.label }}
        </NuxtLink>
        <NuxtLink
          v-if="isDev"
          to="/admin"
          class="text-xs px-3 py-1.5 rounded-lg border border-white/15 text-muted hover:text-white hover:border-primary-cyan/50 transition"
        >
          后台管理
        </NuxtLink>
      </div>

      <!-- 移动端汉堡按钮 -->
      <button
        class="md:hidden flex flex-col justify-center items-center w-10 h-10 gap-1.5"
        aria-label="菜单"
        @click="menuOpen = !menuOpen"
      >
        <span class="w-6 h-0.5 bg-white transition-all" :class="menuOpen ? 'rotate-45 translate-y-2' : ''" />
        <span class="w-6 h-0.5 bg-white transition-all" :class="menuOpen ? 'opacity-0' : ''" />
        <span class="w-6 h-0.5 bg-white transition-all" :class="menuOpen ? '-rotate-45 -translate-y-2' : ''" />
      </button>
    </nav>

    <!-- 移动端下拉菜单 -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      leave-active-class="transition duration-150 ease-in"
      enter-from-class="opacity-0 -translate-y-2"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div v-if="menuOpen" class="md:hidden glass border-t border-white/10 px-6 py-4 space-y-1">
        <NuxtLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="block py-3 text-muted hover:text-white"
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
          后台管理
        </NuxtLink>
      </div>
    </Transition>
  </header>
</template>
