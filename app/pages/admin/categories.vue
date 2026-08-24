<script setup lang="ts">
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const toast = useToast()
// SSR 阶段透传登录 Cookie
const apiHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined
const { data: categories, refresh } = await useAsyncData('admin-cats', () => $fetch('/api/admin/categories', { headers: apiHeaders }))

// 查询条件
const nameFilter = ref('')
const catFilter = ref<number | null>(null)

// 分类筛选下拉（从数据库读取全部分类）
const catOptions = computed(() => [
  { label: '全部分类', value: null },
  ...(categories.value as any[] || []).map((c: any) => ({ label: c.name, value: c.id }))
])

const filtered = computed(() => {
  const list = (categories.value as any[] || [])
  return list.filter((c) => {
    const okName = !nameFilter.value.trim() || c.name.includes(nameFilter.value.trim())
    const okCat = catFilter.value === null || c.id === catFilter.value
    return okName && okCat
  })
})

// 列表分页（基于筛选结果）
const { page, total, totalPages, paged, pageSize } = useAdminPaged(filtered)
watch(filtered, () => { page.value = 1 })

function resetFilter() {
  nameFilter.value = ''
  catFilter.value = null
}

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
    <div class="flex items-center justify-between mb-8">
      <h1 class="text-2xl font-bold">分类管理</h1>
      <UButton color="primary" @click="openCreate">+ 新增分类</UButton>
    </div>

    <!-- 查询区 -->
    <div class="glass p-4 mb-6 flex flex-wrap items-end gap-3">
      <label class="block">
        <span class="text-muted text-xs">分类名称</span>
        <UInput v-model="nameFilter" placeholder="按名称搜索" class="mt-1 w-56" />
      </label>
      <label class="block">
        <span class="text-muted text-xs">分类筛选</span>
        <USelect v-model="catFilter" :items="catOptions" class="mt-1 w-56" />
      </label>
      <UButton color="neutral" variant="outline" @click="resetFilter">重置</UButton>
    </div>

    <!-- 列表 -->
    <div class="glass overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-white/5 text-muted">
          <tr>
            <th class="text-left p-3 w-20">ID</th>
            <th class="text-left p-3">分类名称</th>
            <th class="text-left p-3 w-28">排序</th>
            <th class="text-right p-3 w-40">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in paged" :key="c.id" class="border-t border-white/5">
            <td class="p-3 text-muted">{{ c.id }}</td>
            <td class="p-3">{{ c.name }}</td>
            <td class="p-3 text-muted">{{ c.sort }}</td>
            <td class="p-3 text-right space-x-2">
              <UButton color="primary" variant="link" size="sm" @click="openEdit(c)">编辑</UButton>
              <ConfirmDelete :message="`确定删除「${c.name}」吗？分类下的产品将变为未分类。`" @confirm="remove(c)" />
            </td>
          </tr>
          <tr v-if="!filtered.length">
            <td colspan="4" class="p-8 text-center text-muted">暂无分类</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 分页 -->
    <div class="mt-4 flex items-center justify-between">
      <span class="text-xs text-muted">共 {{ total }} 个分类</span>
      <UPagination v-model:page="page" :total="total" :items-per-page="pageSize" :sibling-count="1" />
    </div>

    <!-- 新增 / 编辑 弹框 -->
    <UModal v-model:open="modalOpen">
      <template #content>
        <div class="p-6 space-y-4">
          <h3 class="text-lg font-bold">{{ editingId ? '编辑分类' : '新增分类' }}</h3>
          <label class="block">
            <span class="text-muted text-sm">分类名称</span>
            <UInput v-model="form.name" placeholder="请输入分类名称" class="mt-1 w-full" />
          </label>
          <label class="block">
            <span class="text-muted text-sm">排序（数字越小越靠前）</span>
            <UInputNumber v-model="form.sort" :min="0" class="mt-1 w-full" />
          </label>
          <div class="flex gap-3 pt-2">
            <UButton color="primary" :loading="saving" @click="save">保存</UButton>
            <UButton color="neutral" variant="outline" @click="modalOpen = false">取消</UButton>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
