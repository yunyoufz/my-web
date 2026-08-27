<script setup lang="ts">
import { h } from 'vue'
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const toast = useToast()
// SSR 阶段透传登录 Cookie
const apiHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined
const { data: categories, refresh } = await useAsyncData('admin-cats', () => $fetch('/api/admin/categories', { headers: apiHeaders }))

// 查询条件
const nameFilter = ref('')

const filtered = computed(() => {
  const list = (categories.value as any[] || [])
  const kw = nameFilter.value.trim()
  return list.filter((c) => !kw || c.name.includes(kw))
})

// 列表分页（基于筛选结果）
const { page, total, totalPages, paged, pageSize } = useAdminPaged(filtered)
watch(filtered, () => { page.value = 1 })

function resetFilter() {
  nameFilter.value = ''
}

// 分类列表列定义（UTable），自定义单元格用 cell 渲染函数
const categoryColumns = [
  { accessorKey: 'id', header: 'ID', meta: { class: { th: 'w-20' } } },
  { accessorKey: 'name', header: '分类名称' },
  { accessorKey: 'sort', header: '排序', meta: { class: { th: 'w-28' } } },
  { id: 'actions', header: '操作', meta: { class: { th: 'text-right w-40', td: 'text-right' } }, cell: ({ row }) => {
    return h('div', { class: 'flex justify-end gap-2' }, [
      h(UButton, { color: 'primary', variant: 'link', size: 'sm', onClick: () => openEdit(row.original) }, () => '编辑'),
      h(ConfirmDelete, { message: `确定删除「${row.original.name}」吗？分类下的产品将变为未分类。`, onConfirm: () => remove(row.original) })
    ])
  } }
]

// 新增 / 编辑 弹框
const modalOpen = ref(false)
const editingId = ref<number | null>(null)
const saving = ref(false)
const form = reactive({ name: '', sort: 0 })

function openCreate() {
  editingId.value = null
  form.name = ''
  form.sort = 0
  modalOpen.value = true
}

function openEdit(cat: any) {
  editingId.value = cat.id
  form.name = cat.name
  form.sort = cat.sort ?? 0
  modalOpen.value = true
}

async function save() {
  if (!form.name.trim()) {
    toast.add({ title: '请输入分类名称', color: 'warning' })
    return
  }
  saving.value = true
  try {
    if (editingId.value) {
      await $fetch('/api/admin/categories', {
        method: 'PUT',
        body: { id: editingId.value, name: form.name.trim(), sort: form.sort }
      })
      toast.add({ title: '保存成功', color: 'success' })
    } else {
      await $fetch('/api/admin/categories', {
        method: 'POST',
        body: { name: form.name.trim(), sort: form.sort }
      })
      toast.add({ title: '添加成功', color: 'success' })
    }
    modalOpen.value = false
    await refresh()
  } catch (err: any) {
    toast.add({ title: '操作失败', description: err?.data?.statusMessage || err?.data?.message || String(err), color: 'error' })
  } finally {
    saving.value = false
  }
}

async function remove(cat: any) {
  try {
    await $fetch(`/api/admin/categories?id=${cat.id}`, { method: 'DELETE' })
    toast.add({ title: '已删除', color: 'success' })
    await refresh()
  } catch (err: any) {
    toast.add({
      title: '删除失败',
      description: err?.data?.statusMessage || err?.data?.message || String(err),
      color: 'error'
    })
  }
}
</script>

<template>
  <div>
    <!-- 标题区：Nuxt UI UPageHeader，粘性贴顶 + 横向撑满内容区 -->
    <UPageHeader
      title="分类管理"
      :ui="{ root: 'sticky top-0 py-4 z-30 bg-default/95 backdrop-blur border-b border-default', container: 'py-0 px-8' }"
    >
      <template #links>
        <UButton color="primary" @click="openCreate">+ 新增分类</UButton>
      </template>
    </UPageHeader>

    <UContainer class="py-6 space-y-6">
      <!-- 查询区 -->
      <div class="glass p-4 flex flex-wrap items-end gap-x-4 gap-y-4">
        <UFormField label="分类名称" orientation="horizontal" :ui="{ root: 'flex items-center gap-2', label: 'text-muted text-xs whitespace-nowrap', wrapper: 'shrink-0', container: 'w-auto' }">
          <UInput v-model="nameFilter" placeholder="按名称搜索" class="w-44" />
        </UFormField>
        <UButton color="neutral" variant="outline" @click="resetFilter" class="self-end">重置</UButton>
      </div>

      <!-- 列表 -->
      <UCard>
        <UTable
          :columns="categoryColumns"
          :data="paged"
          :ui="{ th: 'p-3', td: 'p-3 whitespace-normal' }"
        >
          <template #empty>
            <div class="py-8 text-center text-muted">暂无分类</div>
          </template>
        </UTable>

        <!-- 分页 -->
        <div class="p-4 flex items-center justify-between border-t border-white/5">
          <span class="text-xs text-muted">共 {{ total }} 个分类</span>
          <UPagination v-model:page="page" :total="total" :items-per-page="pageSize" :sibling-count="1" />
        </div>
      </UCard>
    </UContainer>

    <!-- 新增 / 编辑 弹框 -->
    <UModal v-model:open="modalOpen">
      <template #content>
        <div class="p-6 space-y-4">
          <h3 class="text-lg font-bold">{{ editingId ? '编辑分类' : '新增分类' }}</h3>
          <UFormField label="分类名称" :ui="{ label: 'text-muted text-sm' }">
            <UInput v-model="form.name" placeholder="请输入分类名称" class="w-full" />
          </UFormField>
          <UFormField label="排序（数字越小越靠前）" :ui="{ label: 'text-muted text-sm' }">
            <UInputNumber v-model="form.sort" :min="0" class="w-full" />
          </UFormField>
          <div class="flex gap-3 pt-2">
            <UButton color="primary" :loading="saving" @click="save">保存</UButton>
            <UButton color="neutral" variant="outline" @click="modalOpen = false">取消</UButton>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
