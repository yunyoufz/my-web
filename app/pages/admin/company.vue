<script setup lang="ts">
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const toast = useToast()
const { data: company } = await useAsyncData('admin-company', () => $fetch('/api/admin/company'))
const form = reactive({
  name: '', intro: '', contact: '', address: '', logo: ''
})
// 初始化
if (company.value) Object.assign(form, company.value)

async function save() {
  try {
    await $fetch('/api/admin/company', { method: 'POST', body: { ...form } })
    toast.add({ title: '已保存', description: '请到「构建发布」重新生成静态站点', color: 'success' })
  } catch (err: any) {
    toast.add({ title: '保存失败', description: err?.data?.message || String(err), color: 'error' })
  }
}
</script>

<template>
  <div>
    <h1 class="text-2xl font-bold mb-8">企业信息</h1>
    <div class="glass p-6 max-w-2xl space-y-4">
      <label class="block">
        <span class="text-muted text-sm">企业名称</span>
        <UInput v-model="form.name" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">简介</span>
        <UTextarea v-model="form.intro" :rows="4" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">联系方式（支持换行）</span>
        <UTextarea v-model="form.contact" :rows="3" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">地址</span>
        <UInput v-model="form.address" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">Logo 路径</span>
        <UInput v-model="form.logo" class="mt-1 w-full" />
      </label>
      <UButton color="primary" @click="save">保存</UButton>
    </div>
  </div>
</template>
