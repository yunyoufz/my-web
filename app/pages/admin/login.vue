<script setup lang="ts">
// 后台登录页（独立布局，不套侧边栏）
definePageMeta({ layout: false })

const password = ref('')
const loading = ref(false)
const toast = useToast()
const router = useRouter()
const { data: company } = await useCompany()

async function login() {
  if (!password.value) return
  loading.value = true
  try {
    await $fetch('/api/admin/login', { method: 'POST', body: { password: password.value } })
    router.replace('/admin')
  } catch (err: any) {
    toast.add({ title: '登录失败', description: err?.data?.statusMessage || '密码错误', color: 'error' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-ink-900 bg-grid-tech">
    <div class="glass p-8 w-full max-w-sm">
      <div class="flex items-center gap-2 mb-6 justify-center">
        <img v-if="company?.logo" :src="company.logo" class="h-10 w-10 rounded-lg" alt="" />
        <span class="font-bold text-lg">{{ company?.name || '官网' }}</span>
      </div>
      <form class="space-y-4" @submit.prevent="login">
        <label class="block">
          <span class="text-muted text-sm">管理密码</span>
          <UInput
            v-model="password"
            type="password"
            placeholder="请输入管理密码"
            class="mt-1 w-full"
            autofocus
          />
        </label>
        <UButton type="submit" color="primary" block :loading="loading">登 录</UButton>
      </form>
      <p class="mt-4 text-xs text-muted/50 text-center">密码由服务器环境变量 ADMIN_PASSWORD 配置</p>
    </div>
  </div>
</template>
