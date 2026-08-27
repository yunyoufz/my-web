<script setup lang="ts">
import { h } from 'vue'
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

// 站点资产管理：资质证书（About 页）+ 合作伙伴（首页 logo 墙）
const toast = useToast()
const apiHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined
const { data: assets, refresh } = await useAsyncData('admin-assets', () => $fetch('/api/admin/assets', { headers: apiHeaders }))

const TYPE_LABELS: Record<string, string> = {
  qualification: '资质证书',
  partner: '合作伙伴'
}
const activeType = ref<'qualification' | 'partner'>('qualification')
const list = computed(() => (assets.value as any[] || []).filter((a) => a.type === activeType.value))

// 资产列表列定义（UTable），自定义单元格用 cell 渲染函数，操作列按当前 Tab 动态显示空态文案
const assetColumns = [
  { id: 'image', header: '图片', cell: ({ row }) => {
    return h('img', { src: row.original.image, alt: row.original.name, class: 'h-12 w-16 object-cover rounded-md border border-white/10' })
  } },
  { accessorKey: 'name', header: '名称', cell: ({ row }) => row.original.name || '—' },
  { accessorKey: 'link', header: '链接', cell: ({ row }) => {
    return h('span', { class: 'text-muted max-w-[200px] truncate inline-block align-middle' }, row.original.link || '—')
  } },
  { accessorKey: 'sort', header: '排序' },
  { id: 'status', header: '状态', cell: ({ row }) => {
    const v = row.original.status
    return h('span', { class: v ? 'text-primary-teal' : 'text-red-400' }, v ? '显示' : '隐藏')
  } },
  { id: 'actions', header: '操作', meta: { class: { th: 'text-right', td: 'text-right' } }, cell: ({ row }) => {
    return h('div', { class: 'flex justify-end gap-2' }, [
      h(UButton, { color: 'primary', variant: 'link', size: 'sm', onClick: () => openEdit(row.original) }, () => '编辑'),
      h(ConfirmDelete, { message: '确定删除该条目吗？', onConfirm: () => remove(row.original.id) })
    ])
  } }
]

const showForm = ref(false)
const editing = ref<any>(null)
const saving = ref(false)
const form = reactive({
  id: null as number | null,
  name: '',
  image: '',
  link: '',
  sort: 0,
  status: 1
})

const statusChecked = computed({
  get: () => form.status === 1,
  set: (v: boolean) => { form.status = v ? 1 : 0 }
})

function openCreate() {
  editing.value = null
  Object.assign(form, { id: null, name: '', image: '', link: '', sort: 0, status: 1 })
  showForm.value = true
}
function openEdit(a: any) {
  editing.value = a
  Object.assign(form, { id: a.id, name: a.name, image: a.image, link: a.link, sort: a.sort, status: a.status })
  image.edit(form.image) // 编辑回显图片：把已存 URL fetch 成 File 喂给组件预览
  showForm.value = true
}

// 图片字段统一走共享 composable：选图仅暂存，保存时才真正上传，被替换/清空的旧文件保存后才物理删除
const du = useDeferredUpload()
const image = du.register('image', { type: 'assets', get: () => form.image, set: (v) => (form.image = v) })
// 选图即由 UFileUpload 自带预览（v-model 绑 image.file）；编辑回显用 image.edit(url)

async function save() {
  if (!form.image) {
    toast.add({ title: '请上传图片', color: 'error' })
    return
  }
  saving.value = true
  try {
    // 先把选中的图片真正上传（未保存不会落盘，避免垃圾文件）
    await du.uploadAll(apiHeaders)
    if (form.id) {
      await $fetch('/api/admin/assets', { method: 'PUT', body: { ...form } })
    } else {
      await $fetch('/api/admin/assets', { method: 'POST', body: { ...form, type: activeType.value } })
    }
    // 保存成功后才物理删除被替换/清空的旧图片
    await du.flushDeletes(apiHeaders)
    toast.add({ title: '保存成功', color: 'success' })
    showForm.value = false
    await refresh()
  } catch (err: any) {
    toast.add({ title: '保存失败', description: err?.data?.statusMessage || String(err), color: 'error' })
  } finally {
    saving.value = false
  }
}

async function remove(id: number) {
  try {
    await $fetch(`/api/admin/assets?id=${id}`, { method: 'DELETE' })
    toast.add({ title: '已删除', color: 'success' })
    await refresh()
  } catch (err: any) {
    toast.add({ title: '删除失败', description: err?.data?.statusMessage || String(err), color: 'error' })
  }
}
</script>

<template>
  <div>
    <!-- 标题区：Nuxt UI UPageHeader，粘性贴顶 + 横向撑满内容区 -->
    <UPageHeader
      :title="showForm ? (editing ? '编辑' + TYPE_LABELS[activeType] : '新建' + TYPE_LABELS[activeType]) : '资质与伙伴'"
      :ui="{ root: 'sticky top-0 py-4 z-30 bg-default/95 backdrop-blur border-b border-default', container: 'py-0 px-8' }"
    >
      <template #links>
        <UButton v-if="!showForm" color="primary" @click="openCreate">+ 新增{{ TYPE_LABELS[activeType] }}</UButton>
      </template>
    </UPageHeader>

    <!-- 列表区 -->
    <UContainer v-if="!showForm" class="py-6 space-y-6">
      <!-- 类型切换 -->
      <div class="flex gap-2">
        <UButton
          v-for="(label, type) in TYPE_LABELS"
          :key="type"
          :color="activeType === type ? 'primary' : 'neutral'"
          :variant="activeType === type ? 'solid' : 'outline'"
          size="sm"
          @click="activeType = type as any; showForm = false"
        >
          {{ label }}
        </UButton>
      </div>

      <UCard>
        <UTable
          :columns="assetColumns"
          :data="list"
          :ui="{ th: 'p-3', td: 'p-3 whitespace-normal' }"
        >
          <template #empty>
            <div class="py-8 text-center text-muted">暂无{{ TYPE_LABELS[activeType] }}，点击右上角新增</div>
          </template>
        </UTable>
      </UCard>
    </UContainer>

    <!-- 表单 -->
    <UContainer v-else class="pb-24">
      <UCard>
        <div class="space-y-4">
          <label class="block">
            <span class="text-muted text-sm">名称（{{ TYPE_LABELS[activeType] }}名称，悬停/展示用）</span>
            <UInput v-model="form.name" placeholder="如：营业执照 / XX 服饰" class="mt-1 w-full" />
          </label>

          <div>
            <span class="text-muted text-sm">图片（必传）</span>
            <div class="mt-2">
              <UFileUpload
                v-model="image.file"
                accept="image/*"
                class="w-full"
                :ui="{ file: 'relative p-0 h-auto', fileLeadingAvatar: 'w-full h-auto object-contain! rounded-lg' }"
              />
            </div>
          </div>

          <label class="block">
            <span class="text-muted text-sm">跳转链接（可选，留空点击查看大图）</span>
            <UInput v-model="form.link" placeholder="https://" class="mt-1 w-full" />
          </label>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label class="glass flex items-center justify-center gap-2 text-sm text-muted px-4 py-3 rounded-xl cursor-pointer hover:bg-white/5 transition">
              <UCheckbox v-model="statusChecked" />
              显示
            </label>
            <div class="glass flex items-center justify-between gap-3 text-sm text-muted px-4 py-3 rounded-xl">
              <span class="shrink-0">排序</span>
              <UInputNumber v-model="form.sort" :min="0" class="w-28" />
            </div>
          </div>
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
