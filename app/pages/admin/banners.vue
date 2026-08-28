<script setup lang="ts">
import CropFileUpload from '~/components/admin/CropFileUpload.client.vue'
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const toast = useToast()
const apiHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined
const { data: banners, refresh } = await useAsyncData('admin-banners', () => $fetch('/api/admin/banners', { headers: apiHeaders }))
const form = reactive({ id: null as number | null, image: '', title: '', link: '', sort: 0, status: 1 })
const showForm = ref(false)
const saving = ref(false)
// 图片字段统一走共享 composable：选图仅暂存，保存时才真正上传，被替换/清空的旧图保存后才物理删除
const du = useDeferredUpload()
const image = du.register('image', { type: 'banners', get: () => form.image, set: (v) => (form.image = v) })
// 选图即由 UFileUpload 自带预览（v-model 绑 image.file）；编辑回显用 image.edit(url)

function openCreate() {
  Object.assign(form, { id: null, image: '', title: '', link: '', sort: 0, status: 1 })
  showForm.value = true
}
function openEdit(b: any) {
  Object.assign(form, b)
  image.edit(form.image) // 编辑回显轮播图：把已存 URL fetch 成 File 喂给组件预览
  showForm.value = true
}
async function save() {
  saving.value = true
  try {
    // 先把选中的图片真正上传（未保存不会落盘）
    await du.uploadAll(apiHeaders)
    await $fetch('/api/admin/banners', { method: 'POST', body: { ...form } })
    // 保存成功后才物理删除被替换/清空的旧图片
    await du.flushDeletes(apiHeaders)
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
    <!-- 标题区：Nuxt UI UPageHeader 粘性固定 -->
    <!-- 标题区：Nuxt UI UPageHeader，粘性贴顶 + 横向撑满内容区 -->
    <UPageHeader
      :title="showForm ? (editing ? '编辑轮播' : '新建轮播') : '轮播管理'"
      :ui="{ root: 'sticky top-0 py-4 z-30 bg-default/95 backdrop-blur border-b border-default', container: 'py-0 px-8' }"
    >
      <template #links>
        <UButton v-if="!showForm" color="primary" @click="openCreate">+ 新增</UButton>
      </template>
    </UPageHeader>

    <!-- 列表区 -->
    <UContainer v-if="!showForm" class="py-6 grid md:grid-cols-3 gap-4">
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
    </UContainer>

    <!-- 表单 -->
    <UContainer v-else class="pb-24">
      <UCard>
        <div class="space-y-3">
          <div>
            <span class="text-muted text-sm">图片（必传）</span>
            <div class="mt-2">
              <CropFileUpload
                v-model="image.file"
                :aspect="16/9"
                ratio-label="16:9"
                label="轮播图"
                preview-class="aspect-[16/9] w-full"
                :max-size="1600"
              />
            </div>
          </div>
          <label class="block">
            <span class="text-muted text-sm">标题</span>
            <UInput v-model="form.title" class="mt-1 w-full" />
          </label>
          <label class="block">
            <span class="text-muted text-sm">链接</span>
            <UInput v-model="form.link" class="mt-1 w-full" />
          </label>
        </div>
      </UCard>
    </UContainer>

    <!-- 底部固定操作栏：醒目加大、横向撑满内容区、贴底（仅表单态） -->
    <UCard
      v-if="showForm"
      :ui="{ root: 'sticky bottom-0 z-30 bg-default/95 backdrop-blur border-t border-default', body: 'sm:p-4' }"
    >
      <div class="flex justify-end gap-3">
        <UButton color="primary" size="lg" class="px-10 text-base" :loading="saving" @click="save">保存</UButton>
        <UButton color="neutral" variant="outline" size="lg" class="px-10 text-base" @click="showForm = false">取消</UButton>
      </div>
    </UCard>
  </div>
</template>
