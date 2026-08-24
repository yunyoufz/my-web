<script setup lang="ts">
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const toast = useToast()
const apiHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined
const { data: banners, refresh } = await useAsyncData('admin-banners', () => $fetch('/api/admin/banners', { headers: apiHeaders }))
const form = reactive({ id: null as number | null, image: '', title: '', link: '', sort: 0, status: 1 })
const showForm = ref(false)
const saving = ref(false)

function openCreate() {
  Object.assign(form, { id: null, image: '', title: '', link: '', sort: 0, status: 1 })
  showForm.value = true
}
function openEdit(b: any) {
  Object.assign(form, b)
  showForm.value = true
}
async function save() {
  saving.value = true
  try {
    await $fetch('/api/admin/banners', { method: 'POST', body: { ...form } })
    toast.add({ title: '保存成功', color: 'success' })
    showForm.value = false
    await refresh()
  } catch (err: any) {
    toast.add({ title: '保存失败', description: err?.data?.message || String(err), color: 'error' })
  } finally {
    saving.value = false
  }
}
async function remove(id: number) {
  try {
    await $fetch(`/api/admin/banners?id=${id}`, { method: 'DELETE' })
    toast.add({ title: '已删除', color: 'success' })
    await refresh()
  } catch (err: any) {
    toast.add({ title: '删除失败', description: err?.data?.message || String(err), color: 'error' })
  }
}
</script>

<template>
  <div>
    <div class="flex items-center justify-between mb-8">
      <h1 class="text-2xl font-bold">轮播管理</h1>
      <UButton color="primary" @click="openCreate">+ 新增</UButton>
    </div>

    <div v-if="!showForm" class="grid md:grid-cols-3 gap-4">
      <div v-for="b in banners" :key="b.id" class="glass overflow-hidden">
        <img :src="b.image" class="h-32 w-full object-cover" />
        <div class="p-3">
          <p class="font-medium">{{ b.title }}</p>
          <div class="flex justify-between mt-2 text-sm">
            <UButton color="primary" variant="link" size="sm" @click="openEdit(b)">编辑</UButton>
            <ConfirmDelete message="确定删除该轮播图吗？" @confirm="remove(b.id)" />
          </div>
        </div>
      </div>
    </div>

    <div v-else class="glass p-6 max-w-3xl space-y-3 mx-auto">
      <label class="block">
        <span class="text-muted text-sm">图片路径（/uploads/...）</span>
        <UInput v-model="form.image" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">标题</span>
        <UInput v-model="form.title" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">链接</span>
        <UInput v-model="form.link" class="mt-1 w-full" />
      </label>
      <div class="flex gap-3">
        <UButton color="primary" :loading="saving" @click="save">保存</UButton>
        <UButton color="neutral" variant="outline" @click="showForm = false">取消</UButton>
      </div>
    </div>
  </div>
</template>
