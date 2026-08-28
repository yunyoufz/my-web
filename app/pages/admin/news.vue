<script setup lang="ts">
import { h } from 'vue'
import CropFileUpload from '~/components/admin/CropFileUpload.client.vue'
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

// 新闻列表列定义（UTable），自定义单元格用 cell 渲染函数
const newsColumns = [
  { id: 'title', header: '标题', cell: ({ row }) => {
    return h('span', { class: 'max-w-md truncate inline-block align-middle' }, row.original.title)
  } },
  { id: 'created_at', header: '创建时间', cell: ({ row }) => {
    return h('span', { class: 'whitespace-nowrap text-muted' }, (row.original.created_at || '').slice(0, 10))
  } },
  { id: 'status', header: '状态', cell: ({ row }) => {
    const v = row.original.status
    return h('span', { class: v ? 'text-primary-teal' : 'text-red-400' }, v ? '发布' : '下架')
  } },
  { id: 'actions', header: '操作', meta: { class: { th: 'text-right', td: 'text-right' } }, cell: ({ row }) => {
    return h('div', { class: 'flex justify-end gap-2' }, [
      h(UButton, { color: 'primary', variant: 'link', size: 'sm', onClick: () => openEdit(row.original) }, () => '编辑'),
      h(ConfirmDelete, { message: `确定删除「${row.original.title}」吗？删除后不可恢复。`, onConfirm: () => remove(row.original.id) })
    ])
  } }
]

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
// 新闻 content_html 即存储的 HTML（与公开详情页渲染一致），直接回填编辑器。
async function openEdit(n: any) {
  editing.value = n
  Object.assign(form, {
    id: n.id,
    title: n.title,
    summary: n.summary,
    cover: n.cover,
    content: n.content_html || '', // 后端返回即 HTML，直接回填编辑器
    status: n.status,
    sort: n.sort
  })
  cover.edit(form.cover) // 编辑回显封面：把已存 URL fetch 成 File 喂给组件预览
  showForm.value = true
}

// 封面图统一走共享 composable：选图仅暂存，保存时才真正上传，被替换/清空的旧封面保存后才物理删除
const du = useDeferredUpload()
const cover = du.register('cover', { type: 'news', get: () => form.cover, set: (v) => (form.cover = v) })
// 选图即由 UFileUpload 自带预览（v-model 绑 cover.file）；编辑回显用 cover.edit(url)
// 富文本内联图：记录本次会话上传，取消时删除未保存的孤儿图
const richEditorRef = ref()
function cancel() {
  const s = (richEditorRef.value?.getSessionUploads?.() as string[]) || []
  if (s.length) cleanupOrphans(s, apiHeaders)
  showForm.value = false
}

async function save() {
  if (!form.title.trim()) {
    toast.add({ title: '请填写标题', color: 'error' })
    return
  }
  saving.value = true
  try {
    // 封面先真正上传（未保存不会落盘）
    await du.uploadAll(apiHeaders)
    const oldHtml = editing.value?.content_html || ''
    if (form.id) {
      await $fetch('/api/admin/news', { method: 'PUT', body: { ...form } })
    } else {
      await $fetch('/api/admin/news', { method: 'POST', body: { ...form } })
    }
    // 保存成功后：删除被替换/清空的旧封面 + 富文本中被移除/未保留的内联图
    await du.flushDeletes(apiHeaders)
    const session = (richEditorRef.value?.getSessionUploads?.() as string[]) || []
    await cleanupRichTextImages({ oldHtml, newHtml: form.content, sessionUploads: session, headers: apiHeaders })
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
    <!-- 标题区：Nuxt UI UPageHeader，粘性贴顶 + 横向撑满内容区 -->
    <UPageHeader
      :title="showForm ? (editing ? '编辑新闻' : '新建新闻') : '新闻管理'"
      :ui="{ root: 'sticky top-0 py-4 z-30 bg-default/95 backdrop-blur border-b border-default', container: 'py-0 px-8' }"
    >
      <template #links>
        <UButton v-if="!showForm" color="primary" @click="openCreate">+ 新增新闻</UButton>
      </template>
    </UPageHeader>

    <!-- 列表区 -->
    <UContainer v-if="!showForm" class="py-6 space-y-6">
      <!-- 查询区 -->
      <div class="glass p-4 flex flex-wrap items-end gap-x-4 gap-y-4">
        <UFormField label="新闻标题" orientation="horizontal" :ui="{ root: 'flex items-center gap-2', label: 'text-muted text-xs whitespace-nowrap', wrapper: 'shrink-0', container: 'w-auto' }">
          <UInput v-model="titleFilter" placeholder="按标题搜索" icon="i-lucide-search" class="w-52" />
        </UFormField>
        <UFormField label="状态" orientation="horizontal" :ui="{ root: 'flex items-center gap-2', label: 'text-muted text-xs whitespace-nowrap', wrapper: 'shrink-0', container: 'w-auto' }">
          <USelect
            v-model="statusFilter"
            :items="[{ label: '全部状态', value: 'all' }, { label: '发布', value: 1 }, { label: '下架', value: 0 }]"
            class="w-32"
          />
        </UFormField>
        <UButton color="neutral" variant="outline" @click="resetFilter" class="self-end">重置</UButton>
      </div>

      <UCard>
        <UTable
          :columns="newsColumns"
          :data="paged"
          :ui="{ th: 'p-3', td: 'p-3 whitespace-normal' }"
        >
          <template #empty>
            <div class="py-8 text-center text-muted">暂无符合条件的新闻</div>
          </template>
        </UTable>

        <!-- 分页 -->
        <div class="p-4 flex items-center justify-between border-t border-white/5">
          <span class="text-xs text-muted">共 {{ total }} 条新闻</span>
          <UPagination v-model:page="page" :total="total" :items-per-page="pageSize" :sibling-count="1" />
        </div>
      </UCard>
    </UContainer>

    <!-- 表单 -->
    <UContainer v-else class="pb-24">
      <UCard>
        <div class="space-y-4">
          <UFormField label="标题" :ui="{ label: 'text-muted text-sm' }">
            <UInput v-model="form.title" placeholder="请输入新闻标题" class="w-full" />
          </UFormField>
          <UFormField label="摘要（列表页显示）" :ui="{ label: 'text-muted text-sm' }">
            <UTextarea v-model="form.summary" :rows="2" class="w-full" />
          </UFormField>

          <div>
            <span class="text-muted text-sm">封面图</span>
            <div class="mt-2">
              <CropFileUpload
                v-model="cover.file"
                :aspect="16/9"
                ratio-label="16:9"
                label="封面图"
                preview-class="aspect-[16/9] w-full"
                :max-size="1600"
              />
            </div>
          </div>

          <div>
            <span class="text-muted text-sm">正文（富文本）</span>
            <RichEditor v-model="form.content" upload-type="news" ref="richEditorRef" class="mt-2" />
            <p v-if="editing" class="text-muted/60 text-xs mt-1">已回填原文，改动后保存将覆盖</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label class="glass flex items-center justify-center gap-2 text-sm text-muted px-4 py-3 rounded-xl cursor-pointer hover:bg-white/5 transition">
              <UCheckbox v-model="statusChecked" />
              发布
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
        <UButton color="neutral" variant="outline" size="lg" class="px-10 text-base" @click="cancel">取消</UButton>
      </div>
    </UCard>
  </div>
</template>
