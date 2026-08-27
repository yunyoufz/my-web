<script setup lang="ts">
// 后台独立布局（侧边栏，不套用全站导航）
// 登录态由全局路由中间件 app/middleware/admin-auth.global.ts 守卫
const router = useRouter()
const toast = useToast()
const { data: company } = await useCompany()

async function logout() {
  await $fetch('/api/admin/logout', { method: 'POST' }).catch(() => {})
  toast.add({ title: '已退出登录' })
  router.replace('/admin/login')
}

const menu = [
  { to: '/admin', label: '仪表盘', exact: true },
  { to: '/admin/products', label: '产品管理' },
  { to: '/admin/categories', label: '分类管理' },
  { to: '/admin/news', label: '新闻管理' },
  { to: '/admin/assets', label: '资质与伙伴' },
  { to: '/admin/banners', label: '轮播管理' },
  { to: '/admin/company', label: '企业信息' },
  { to: '/admin/build', label: '构建发布' }
]
</script>

<template>
  <div class="h-screen flex bg-ink-900 overflow-hidden">
    <aside class="w-56 shrink-0 border-r border-white/10 bg-ink-800/60 p-4 flex flex-col overflow-y-auto">
      <div class="flex items-center gap-2 mb-8 px-2">
        <img v-if="company?.logo" :src="company.logo" class="h-8 w-8 rounded-lg" alt="" />
        <span class="font-bold">{{ company?.name || '官网' }}</span>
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
      <div class="mt-8 space-y-1">
        <NuxtLink to="/" class="block px-3 py-2 text-xs text-muted/60 hover:text-primary-cyan">
          ← 返回官网
        </NuxtLink>
        <UButton
          color="error"
          variant="ghost"
          size="sm"
          icon="i-lucide-log-out"
          class="w-full justify-start"
          @click="logout"
        >
          退出登录
        </UButton>
      </div>
    </aside>
    <main class="flex-1 px-0 overflow-auto">
      <slot />
    </main>
  </div>
</template>

