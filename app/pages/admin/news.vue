<script setup lang="ts">
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const toast = useToast()
// SSR 阶段透传登录 Cookie
const apiHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined
const { data: news, refresh } = await useAsyncData('admin-news', () => $fetch('/api/admin/news', { headers: apiHeaders }))

// 列表筛选
const titleFilter = ref('')
const statusFilter = ref<'all' | 1 | 0>('all')

const filtered = computed(() => {
  const kw = titleFilter.value.trim().toLowerCase()
  return (news.value as any[] || []).filter((n) => {
    const okTitle = !kw || (n.title || '').toLowerCase().includes(kw)
    const okStatus = statusFilter.value === 'all' || Number(n.status ?? 1) === statusFilter.value
    return okTitle && okStatus
  })
})

function resetFilter() {
  titleFilter.value = ''
  statusFilter.value = 'all'
}

// 列表分页（基于筛选结果）
const { page, total, totalPages, paged, pageSize } = useAdminPaged(filtered)
watch(filtered, () => { page.value = 1 })

const showForm = ref(false)
const editing = ref<any>(null)
const saving = ref(false)
const form = reactive({
  id: null as number | null,
  title: '',
  summary: '',
  cover: '',
  content: '',
  status: 1,
  sort: 0
})

const statusChecked = computed({
  get: () => form.status === 1,
  set: (v: boolean) => { form.status = v ? 1 : 0 }
})

function openCreate() {
  editing.value = null
  Object.assign(form, { id: null, title: '', summary: '', cover: '', content: '', status: 1, sort: 0 })
  showForm.value = true
}
function openEdit(n: any) {
  editing.value = n
  Object.assign(form, {
    id: n.id,
    title: n.title,
    summary: n.summary,
    cover: n.cover,
    content: '', // 富文本编辑器不回填，留空则保留原正文
    status: n.status,
    sort: n.sort
  })
  showForm.value = true
}

async function uploadCover(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    const fd = new FormData()
    fd.append('file', file)
    const res: any = await $fetch('/api/admin/upload', { method: 'POST', body: fd })
    form.cover = res.url
  } catch (err: any) {
    toast.add({ title: '上传失败', description: err?.data?.message || String(err), color: 'error' })
  }
}

async function save() {
  if (!form.title.trim()) {
    toast.add({ title: '请填写标题', color: 'error' })
    return
  }
  saving.value = true
  try {
    if (form.id) {
      await $fetch('/api/admin/news', { method: 'PUT', body: { ...form } })
    } else {
      await $fetch('/api/admin/news', { method: 'POST', body: { ...form } })
    }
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
    await $fetch(`/api/admin/news?id=${id}`, { method: 'DELETE' })
    toast.add({ title: '已删除', color: 'success' })
    await refresh()
  } catch (err: any) {
    toast.add({ title: '删除失败', description: err?.data?.statusMessage || String(err), color: 'error' })
  }
}
</script>

<template>
  <div>
    <div class="flex items-center justify-between mb-8">
      <h1 class="text-2xl font-bold">新闻管理</h1>
      <UButton color="primary" @click="openCreate">+ 新增新闻</UButton>
    </div>

    <!-- 查询区 -->
    <div v-if="!showForm" class="glass p-4 mb-6 flex flex-wrap items-end gap-3">
      <label class="block">
        <span class="text-muted text-xs">新闻标题</span>
        <UInput v-model="titleFilter" placeholder="按标题搜索" icon="i-lucide-search" class="mt-1 w-56" />
      </label>
      <label class="block">
        <span class="text-muted text-xs">状态</span>
        <USelect
          v-model="statusFilter"
          :items="[{ label: '全部状态', value: 'all' }, { label: '发布', value: 1 }, { label: '下架', value: 0 }]"
          class="mt-1 w-32"
        />
      </label>
      <UButton color="neutral" variant="outline" @click="resetFilter">重置</UButton>
    </div>

    <div v-if="!showForm" class="glass overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-white/5 text-muted">
          <tr>
            <th class="text-left p-3">标题</th>
            <th class="text-left p-3">发布时间</th>
            <th class="text-left p-3">状态</th>
            <th class="text-right p-3">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="n in paged" :key="n.id" class="border-t border-white/5">
            <td class="p-3 max-w-md truncate">{{ n.title }}</td>
            <td class="p-3 text-muted whitespace-nowrap">{{ (n.created_at || '').slice(0, 10) }}</td>
            <td class="p-3">
              <span :class="n.status ? 'text-primary-teal' : 'text-red-400'">{{ n.status ? '发布' : '下架' }}</span>
            </td>
            <td class="p-3 text-right space-x-2">
              <UButton color="primary" variant="link" size="sm" @click="openEdit(n)">编辑</UButton>
              <ConfirmDelete :message="`确定删除「${n.title}」吗？删除后不可恢复。`" @confirm="remove(n.id)" />
            </td>
          </tr>
          <tr v-if="!filtered.length">
            <td colspan="4" class="p-8 text-center text-muted">暂无符合条件的新闻</td>
          </tr>
        </tbody>
      </table>

      <!-- 分页 -->
      <div class="p-4 flex items-center justify-between border-t border-white/5">
        <span class="text-xs text-muted">共 {{ total }} 条新闻</span>
        <UPagination v-model:page="page" :total="total" :items-per-page="pageSize" :sibling-count="1" />
      </div>
    </div>

    <!-- 表单 -->
    <div v-else class="glass p-6 space-y-4 max-w-5xl mx-auto">
      <label class="block">
        <span class="text-muted text-sm">标题</span>
        <UInput v-model="form.title" placeholder="请输入新闻标题" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">摘要（列表页显示）</span>
        <UTextarea v-model="form.summary" :rows="2" class="mt-1 w-full" />
      </label>

      <div>
        <span class="text-muted text-sm">封面图</span>
        <div class="flex items-center gap-3 mt-2">
          <img v-if="form.cover" :src="form.cover" class="h-20 w-32 object-cover rounded-lg border border-white/10" alt="cover" />
          <span v-else class="text-muted/50 text-sm">未设置（将显示占位图标）</span>
          <UInput type="file" accept="image/*" @change="uploadCover" />
        </div>
      </div>

      <div>
        <span class="text-muted text-sm">正文（富文本）</span>
        <RichEditor v-model="form.content" class="mt-2" />
        <p v-if="editing" class="text-muted/60 text-xs mt-1">留空则保留原正文</p>
      </div>

      <div class="flex items-center gap-6">
        <label class="flex items-center gap-2 text-sm text-muted">
          <UCheckbox v-model="statusChecked" />
          发布
        </label>
        <label class="flex items-center gap-2 text-sm text-muted">
          <span>排序</span>
          <UInputNumber v-model="form.sort" :min="0" class="w-28" />
        </label>
      </div>

      <div class="flex gap-3 pt-2">
        <UButton color="primary" :loading="saving" @click="save">保存</UButton>
        <UButton color="neutral" variant="outline" @click="showForm = false">取消</UButton>
      </div>
    </div>
  </div>
</template>
