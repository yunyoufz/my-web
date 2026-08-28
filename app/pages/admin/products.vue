<script setup lang="ts">
import { h, onBeforeUnmount } from 'vue'
import CropImageModal from '~/components/admin/CropImageModal.client.vue'
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const toast = useToast()
// SSR 阶段透传登录 Cookie（否则内部 $fetch 调 /api/admin/* 会被鉴权中间件 401）
const apiHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined
const { data: products, refresh } = await useAsyncData('admin-products', () => $fetch('/api/admin/products', { headers: apiHeaders }))
const { data: categories } = await useAsyncData('admin-cat', () => $fetch('/api/admin/categories', { headers: apiHeaders }))

// 列表筛选
const nameFilter = ref('')
const catFilter = ref<number | null>(null)
const statusFilter = ref<'all' | 1 | 0>('all')
const featuredFilter = ref<'all' | 1 | 0>('all')

const filtered = computed(() => {
  const kw = nameFilter.value.trim().toLowerCase()
  return (products.value as any[] || []).filter((p) => {
    const okName = !kw || (p.name || '').toLowerCase().includes(kw) || (p.slug || '').toLowerCase().includes(kw)
    const okCat = catFilter.value === null || Number(p.category_id) === catFilter.value
    const okStatus = statusFilter.value === 'all' || Number(p.status ?? 1) === statusFilter.value
    const okFeatured = featuredFilter.value === 'all' || Number(p.featured ?? 0) === featuredFilter.value
    return okName && okCat && okStatus && okFeatured
  })
})

function resetFilter() {
  nameFilter.value = ''
  catFilter.value = null
  statusFilter.value = 'all'
  featuredFilter.value = 'all'
}

// 产品列表列定义（UTable / TanStack 格式，自定义单元格用 cell 渲染函数）
const productColumns = [
  { accessorKey: 'name', header: '名称' },
  { accessorKey: 'category_name', header: '分类' },
  { accessorKey: 'price_range', header: '价格' },
  { id: 'status', header: '状态', cell: ({ row }) => {
    const v = row.original.status
    return h('span', { class: v ? 'text-primary-teal' : 'text-red-400' }, v ? '上架' : '下架')
  } },
  { id: 'featured', header: '首页', cell: ({ row }) => {
    return Number(row.original.featured)
      ? h(UIcon, { name: 'i-lucide-star', class: 'w-4 h-4 text-yellow-400' })
      : h('span', { class: 'text-muted/40' }, '—')
  } },
  { id: 'actions', header: '操作', meta: { class: { th: 'text-right', td: 'text-right' } }, cell: ({ row }) => {
    return h('div', { class: 'flex justify-end gap-2' }, [
      h(UButton, { color: 'primary', variant: 'link', size: 'sm', onClick: () => openEdit(row.original) }, () => '编辑'),
      h(ConfirmDelete, { message: `确定删除「${row.original.name}」吗？删除后不可恢复。`, onConfirm: () => remove(row.original.id) })
    ])
  } }
]

// 列表分页（基于筛选结果）
const { page, total, totalPages, paged, pageSize } = useAdminPaged(filtered)
watch(filtered, () => { page.value = 1 })

// 扁平子分类供下拉
const flatCats = computed(() => {
  const list: any[] = []
  ;(categories.value as any[] || []).forEach((c) => {
    list.push(c)
    ;(c.children || []).forEach((ch: any) => list.push(ch))
  })
  return list
})

const showForm = ref(false)
const editing = ref<any>(null)
const saving = ref(false)
const form = reactive({
  id: null as number | null,
  category_id: null as number | null,
  name: '',
  spec: '',
  price_range: '',
  images: [] as string[],
  content: '',
  status: 1,
  sort: 0,
  featured: 0
})

const statusChecked = computed({
  get: () => form.status === 1,
  set: (v: boolean) => { form.status = v ? 1 : 0 }
})

const featuredChecked = computed({
  get: () => form.featured === 1,
  set: (v: boolean) => { form.featured = v ? 1 : 0 }
})

function openCreate() {
  editing.value = null
  Object.assign(form, { id: null, category_id: null, name: '', spec: '', price_range: '', images: [], content: '', status: 1, sort: 0, featured: 0 })
  resetImages()
  showForm.value = true
}
// 后台编辑回显直接取后端返回的 content_html（存储即 HTML，居中/字色/底色等样式完整保留）。
async function openEdit(p: any) {
  editing.value = p
  const imgs: string[] = JSON.parse(p.images || '[]')
  Object.assign(form, {
    id: p.id,
    category_id: p.category_id,
    name: p.name,
    spec: p.spec,
    price_range: p.price_range,
    images: imgs,
    content: p.content_html || '', // 后端返回即 HTML，直接回填编辑器
    status: p.status,
    sort: p.sort,
    featured: Number(p.featured ?? 0)
  })
  await loadSavedImages(imgs)
  showForm.value = true
}

// 产品图集：选图后逐张弹出裁剪框锁 1:1 比例，裁完 add 进列表；
// 已存的服务端图片（URL）在打开编辑时 fetch 成 File 一并预览，并用 savedUrlMap 记录 File→已存URL。
interface ProductImageItem { file: File; url: string }
const productImages = ref<ProductImageItem[]>([])
const savedUrlMap = new Map<File, string>()

function revokeImages() {
  productImages.value.forEach((it) => URL.revokeObjectURL(it.url))
}
function resetImages() {
  revokeImages()
  productImages.value = []
  savedUrlMap.clear()
}
async function loadSavedImages(urls: string[]) {
  resetImages()
  await Promise.all(urls.map(async (url) => {
    try {
      const res = await fetch(url)
      const blob = await res.blob()
      const name = decodeURIComponent((url.split('/').pop() || 'image.png').split('?')[0] || 'image.png')
      const file = new File([blob], name, { type: blob.type || 'image/png' })
      savedUrlMap.set(file, url)
      productImages.value.push({ file, url: URL.createObjectURL(file) })
    } catch { /* 跳过无法加载的已存图 */ }
  }))
}

// 逐张裁剪上传
const fileInput = ref<HTMLInputElement | null>(null)
const showCrop = ref(false)
const cropSrc = ref('')
const cropName = ref('')
const cropQueue = ref<{ url: string; name: string }[]>([])

function pickImages() {
  fileInput.value?.click()
}
function onSelect(e: Event) {
  const input = e.target as HTMLInputElement
  const files = Array.from(input.files || [])
  input.value = ''
  if (!files.length) return
  cropQueue.value.push(...files.map((f) => ({ url: URL.createObjectURL(f), name: f.name })))
  if (!showCrop.value) startNextCrop()
}
function startNextCrop() {
  const next = cropQueue.value[0]
  if (!next) { showCrop.value = false; return }
  cropSrc.value = next.url
  cropName.value = next.name
  showCrop.value = true
}
function renameToType(name: string, type: string) {
  const base = name.replace(/\.[^./\\]+$/, '') || 'image'
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg'
  return `${base}.${ext}`
}
function onCropConfirm(blob: Blob) {
  const name = renameToType(cropName.value, 'image/webp')
  const cropped = new File([blob], name, { type: 'image/webp' })
  productImages.value.push({ file: cropped, url: URL.createObjectURL(cropped) })
  shiftQueue()
}
function onCropCancel() {
  shiftQueue()
}
function shiftQueue() {
  const done = cropQueue.value.shift()
  if (done) URL.revokeObjectURL(done.url)
  if (cropQueue.value.length) startNextCrop()
  else { showCrop.value = false; cropSrc.value = ''; cropName.value = '' }
}
function removeImage(i: number) {
  const it = productImages.value[i]
  if (!it) return
  URL.revokeObjectURL(it.url)
  productImages.value.splice(i, 1)
}
onBeforeUnmount(() => {
  revokeImages()
  cropQueue.value.forEach((q) => URL.revokeObjectURL(q.url))
})
// 富文本内联图：记录本次会话上传，保存/取消时按 HTML 差异删旧、删未保存的孤儿图
const richEditorRef = ref()
function cancel() {
  const s = (richEditorRef.value?.getSessionUploads?.() as string[]) || []
  if (s.length) cleanupOrphans(s, apiHeaders)
  showForm.value = false
}

async function save() {
  saving.value = true
  try {
    const oldHtml = editing.value?.content_html || ''
    // 图片：上传新增的、保留未删的已存图、物理删除被移除的已存图
    const finalImages: string[] = []
    const keptSaved = new Set<string>()
    const newFiles: File[] = []
    for (const it of productImages.value) {
      const url = savedUrlMap.get(it.file)
      if (url) { finalImages.push(url); keptSaved.add(url) }
      else newFiles.push(it.file)
    }
    for (const file of newFiles) {
      const fd = new FormData()
      fd.append('file', file)
      const q = new URLSearchParams({ type: 'products' })
      if (form.category_id) q.set('categoryId', String(form.category_id))
      const res: any = await $fetch(`/api/admin/upload?${q.toString()}`, { method: 'POST', body: fd })
      finalImages.push(res.url)
    }
    for (const [file, url] of savedUrlMap) {
      if (!keptSaved.has(url)) {
        try { await deleteUploadFile(url, apiHeaders) } catch { /* 忽略删除失败 */ }
      }
    }
    form.images = finalImages
    if (form.id) {
      await $fetch('/api/admin/products', {
        method: 'PUT',
        body: { ...form, images: form.images }
      })
    } else {
      await $fetch('/api/admin/products', {
        method: 'POST',
        body: { ...form, images: form.images }
      })
    }
    const session = (richEditorRef.value?.getSessionUploads?.() as string[]) || []
    await cleanupRichTextImages({ oldHtml, newHtml: form.content, sessionUploads: session, headers: apiHeaders })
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
    await $fetch(`/api/admin/products?id=${id}`, { method: 'DELETE' })
    toast.add({ title: '已删除', color: 'success' })
    await refresh()
  } catch (err: any) {
    toast.add({ title: '删除失败', description: err?.data?.message || String(err), color: 'error' })
  }
}
</script>

<template>
  <div>
    <!-- 标题区：Nuxt UI UPageHeader，粘性贴顶 + 横向撑满内容区 -->
    <UPageHeader
      :title="showForm ? (editing ? '编辑产品' : '新建产品') : '产品管理'"
      :ui="{ root: 'sticky top-0 py-4 z-30 bg-default/95 backdrop-blur border-b border-default', container: 'py-0 px-8' }"
    >
      <template #links>
        <UButton v-if="!showForm" color="primary" @click="openCreate">+ 新增产品</UButton>
      </template>
    </UPageHeader>

    <!-- 列表区 -->
    <UContainer v-if="!showForm" class="py-6 space-y-6">
      <!-- 查询区 -->
      <div class="glass p-4 flex flex-wrap items-end gap-x-4 gap-y-4">
        <UFormField label="产品名称" orientation="horizontal" :ui="{ root: 'flex items-center gap-2', label: 'text-muted text-xs whitespace-nowrap', wrapper: 'shrink-0', container: 'w-auto' }">
          <UInput v-model="nameFilter" placeholder="按名称/Slug 搜索" icon="i-lucide-search" class="w-44" />
        </UFormField>
        <UFormField label="分类" orientation="horizontal" :ui="{ root: 'flex items-center gap-2', label: 'text-muted text-xs whitespace-nowrap', wrapper: 'shrink-0', container: 'w-auto' }">
          <USelect
            v-model="catFilter"
            :items="[{ label: '全部分类', value: null }, ...flatCats.map((c: any) => ({ label: c.name, value: c.id }))]"
            class="w-40"
          />
        </UFormField>
        <UFormField label="状态" orientation="horizontal" :ui="{ root: 'flex items-center gap-2', label: 'text-muted text-xs whitespace-nowrap', wrapper: 'shrink-0', container: 'w-auto' }">
          <USelect
            v-model="statusFilter"
            :items="[{ label: '全部状态', value: 'all' }, { label: '上架', value: 1 }, { label: '下架', value: 0 }]"
            class="w-28"
          />
        </UFormField>
        <UFormField label="首页展示" orientation="horizontal" :ui="{ root: 'flex items-center gap-2', label: 'text-muted text-xs whitespace-nowrap', wrapper: 'shrink-0', container: 'w-auto' }">
          <USelect
            v-model="featuredFilter"
            :items="[{ label: '全部', value: 'all' }, { label: '已勾选', value: 1 }, { label: '未勾选', value: 0 }]"
            class="w-28"
          />
        </UFormField>
        <UButton color="neutral" variant="outline" @click="resetFilter" class="self-end">重置</UButton>
      </div>

      <UCard>
        <UTable
          :columns="productColumns"
          :data="paged"
          :ui="{ th: 'p-3', td: 'p-3 whitespace-normal' }"
        >
          <template #empty>
            <div class="py-8 text-center text-muted">暂无符合条件的产品</div>
          </template>
        </UTable>

        <!-- 分页 -->
        <div class="p-4 flex items-center justify-between border-t border-white/5">
          <span class="text-xs text-muted">共 {{ total }} 个产品</span>
          <UPagination v-model:page="page" :total="total" :items-per-page="pageSize" :sibling-count="1" />
        </div>
      </UCard>
    </UContainer>

    <!-- 表单 -->
    <UContainer v-else class="pb-24">
      <UCard>
        <div class="space-y-4">
          <div class="grid md:grid-cols-2 gap-4">
            <UFormField label="名称" :ui="{ label: 'text-muted text-sm' }">
              <UInput v-model="form.name" placeholder="请输入产品名称" class="w-full" />
            </UFormField>
            <UFormField label="分类" :ui="{ label: 'text-muted text-sm' }">
              <USelect
                v-model="form.category_id"
                :items="[{ label: '未分类', value: null }, ...flatCats.map((c: any) => ({ label: c.name, value: c.id }))]"
                class="w-full"
              />
            </UFormField>
            <UFormField label="规格" :ui="{ label: 'text-muted text-sm' }">
              <UInput v-model="form.spec" placeholder="如：320g 针织布" class="w-full" />
            </UFormField>
            <UFormField label="价格区间" :ui="{ label: 'text-muted text-sm' }">
              <UInput v-model="form.price_range" placeholder="如：¥18-25/米" class="w-full" />
            </UFormField>
          </div>

          <div>
            <span class="text-muted text-sm">图片（可多张，建议比例 1:1；保存时才上传，可在弹窗内逐张裁剪）</span>
            <div class="mt-2">
              <input ref="fileInput" type="file" accept="image/*" multiple class="hidden" @change="onSelect" />
              <UButton icon="i-lucide-image-plus" variant="soft" @click="pickImages">添加图片</UButton>
              <div class="mt-3 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                <div
                  v-for="(it, i) in productImages"
                  :key="i"
                  class="relative group"
                >
                  <img :src="it.url" class="aspect-square w-full object-cover rounded-lg border border-default" />
                  <UButton
                    icon="i-lucide-trash-2"
                    size="xs"
                    color="error"
                    variant="solid"
                    class="absolute right-1 top-1"
                    @click="removeImage(i)"
                  />
                  <span v-if="savedUrlMap.has(it.file)" class="absolute left-1 bottom-1 text-[10px] bg-black/60 text-white px-1 rounded">已存</span>
                </div>
              </div>
            </div>
            <CropImageModal
              v-model:open="showCrop"
              :src="cropSrc"
              :aspect="1"
              ratio-label="1:1"
              :max-size="1200"
              title="裁剪产品图"
              @confirm="onCropConfirm"
              @cancel="onCropCancel"
            />
          </div>

          <div>
            <span class="text-muted text-sm">详情（富文本）</span>
            <RichEditor v-model="form.content" upload-type="products" :category-id="form.category_id" ref="richEditorRef" class="mt-2" />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <label class="glass flex items-center justify-center gap-2 text-sm text-muted px-4 py-3 rounded-xl cursor-pointer hover:bg-white/5 transition">
              <UCheckbox v-model="statusChecked" />
              上架
            </label>
            <label class="glass flex items-center justify-center gap-2 text-sm text-muted px-4 py-3 rounded-xl cursor-pointer hover:bg-white/5 transition">
              <UCheckbox v-model="featuredChecked" />
              首页展示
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
