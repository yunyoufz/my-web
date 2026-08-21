<script setup lang="ts">
// 后台独立布局（侧边栏，不套用全站导航）
const menu = [
  { to: '/admin', label: '仪表盘', exact: true },
  { to: '/admin/products', label: '产品管理' },
  { to: '/admin/categories', label: '分类管理' },
  { to: '/admin/banners', label: '轮播管理' },
  { to: '/admin/company', label: '企业信息' },
  { to: '/admin/build', label: '构建发布' }
]
</script>

<template>
  <div class="min-h-screen flex bg-ink-900">
    <aside class="w-56 shrink-0 border-r border-white/10 bg-ink-800/60 p-4">
      <div class="flex items-center gap-2 mb-8 px-2">
        <img src="/uploads/logo.png" class="h-8 w-8 rounded-lg" alt="" />
        <span class="font-bold">运优 · 后台</span>
      </div>
      <nav class="space-y-1 text-sm">
        <NuxtLink
          v-for="m in menu"
          :key="m.to"
          :to="m.to"
          :exact="m.exact"
          class="block px-3 py-2 rounded-lg text-muted hover:text-white hover:bg-white/5 transition"
          active-class="!text-white bg-primary-blue/30"
        >
          {{ m.label }}
        </NuxtLink>
      </nav>
      <NuxtLink to="/" class="block mt-8 px-3 py-2 text-xs text-muted/60 hover:text-primary-cyan">
        ← 返回官网
      </NuxtLink>
    </aside>
    <main class="flex-1 p-8 overflow-auto">
      <slot />
    </main>
  </div>
</template>
