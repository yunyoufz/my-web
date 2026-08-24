<script setup lang="ts">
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
  showForm.value = true
}
function openEdit(p: any) {
  editing.value = p
  Object.assign(form, {
    id: p.id,
    category_id: p.category_id,
    name: p.name,
    spec: p.spec,
    price_range: p.price_range,
    images: JSON.parse(p.images || '[]'),
    content: '',
    status: p.status,
    sort: p.sort,
    featured: Number(p.featured ?? 0)
  })
  showForm.value = true
}

async function uploadImage(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    const fd = new FormData()
    fd.append('file', file)
    const res: any = await $fetch('/api/admin/upload', { method: 'POST', body: fd })
    form.images.push(res.url)
  } catch (err: any) {
    toast.add({ title: '上传失败', description: err?.data?.message || String(err), color: 'error' })
  }
}

async function save() {
  saving.value = true
  try {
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
    <div class="flex items-center justify-between mb-8">
      <h1 class="text-2xl font-bold">产品管理</h1>
      <UButton color="primary" @click="openCreate">+ 新增产品</UButton>
    </div>

    <!-- 查询区 -->
    <div v-if="!showForm" class="glass p-4 mb-6 flex flex-wrap items-end gap-3">
      <label class="block">
        <span class="text-muted text-xs">产品名称</span>
        <UInput v-model="nameFilter" placeholder="按名称/Slug 搜索" icon="i-lucide-search" class="mt-1 w-52" />
      </label>
      <label class="block">
        <span class="text-muted text-xs">分类</span>
        <USelect
          v-model="catFilter"
          :items="[{ label: '全部分类', value: null }, ...flatCats.map((c: any) => ({ label: c.name, value: c.id }))]"
          class="mt-1 w-44"
        />
      </label>
      <label class="block">
        <span class="text-muted text-xs">状态</span>
        <USelect
          v-model="statusFilter"
          :items="[{ label: '全部状态', value: 'all' }, { label: '上架', value: 1 }, { label: '下架', value: 0 }]"
          class="mt-1 w-32"
        />
      </label>
      <label class="block">
        <span class="text-muted text-xs">首页展示</span>
        <USelect
          v-model="featuredFilter"
          :items="[{ label: '全部', value: 'all' }, { label: '已勾选', value: 1 }, { label: '未勾选', value: 0 }]"
          class="mt-1 w-32"
        />
      </label>
      <UButton color="neutral" variant="outline" @click="resetFilter">重置</UButton>
    </div>

    <div v-if="!showForm" class="glass overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-white/5 text-muted">
          <tr>
            <th class="text-left p-3">名称</th>
            <th class="text-left p-3">分类</th>
            <th class="text-left p-3">价格</th>
            <th class="text-left p-3">状态</th>
            <th class="text-left p-3">首页</th>
            <th class="text-right p-3">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in paged" :key="p.id" class="border-t border-white/5">
            <td class="p-3">{{ p.name }}</td>
            <td class="p-3 text-muted">{{ p.category_name }}</td>
            <td class="p-3 text-muted">{{ p.price_range }}</td>
            <td class="p-3">
              <span :class="p.status ? 'text-primary-teal' : 'text-red-400'">{{ p.status ? '上架' : '下架' }}</span>
            </td>
            <td class="p-3">
              <UIcon v-if="Number(p.featured)" name="i-lucide-star" class="w-4 h-4 text-yellow-400" />
              <span v-else class="text-muted/40">—</span>
            </td>
            <td class="p-3 text-right space-x-2">
              <UButton color="primary" variant="link" size="sm" @click="openEdit(p)">编辑</UButton>
              <ConfirmDelete :message="`确定删除「${p.name}」吗？删除后不可恢复。`" @confirm="remove(p.id)" />
            </td>
          </tr>
          <tr v-if="!paged.length">
            <td colspan="6" class="p-8 text-center text-muted">暂无符合条件的产品</td>
          </tr>
        </tbody>
      </table>

      <!-- 分页 -->
      <div class="p-4 flex items-center justify-between border-t border-white/5">
        <span class="text-xs text-muted">共 {{ total }} 个产品</span>
        <UPagination v-model:page="page" :total="total" :items-per-page="pageSize" :sibling-count="1" />
      </div>
    </div>

    <!-- 表单 -->
    <div v-else class="glass p-6 space-y-4 max-w-5xl mx-auto">
      <div class="grid md:grid-cols-2 gap-4">
        <label class="block">
          <span class="text-muted text-sm">名称</span>
          <UInput v-model="form.name" placeholder="请输入产品名称" class="mt-1 w-full" />
        </label>
        <label class="block">
          <span class="text-muted text-sm">分类</span>
          <USelect
            v-model="form.category_id"
            :items="[{ label: '未分类', value: null }, ...flatCats.map((c: any) => ({ label: c.name, value: c.id }))]"
            class="mt-1 w-full"
          />
        </label>
        <label class="block">
          <span class="text-muted text-sm">规格</span>
          <UInput v-model="form.spec" placeholder="如：320g 针织布" class="mt-1 w-full" />
        </label>
        <label class="block">
          <span class="text-muted text-sm">价格区间</span>
          <UInput v-model="form.price_range" placeholder="如：¥18-25/米" class="mt-1 w-full" />
        </label>
      </div>

      <div>
        <span class="text-muted text-sm">图片</span>
        <div class="flex flex-wrap gap-2 mt-2">
          <img v-for="(img, i) in form.images" :key="i" :src="img" class="h-20 w-20 object-cover rounded-lg border border-white/10" />
        </div>
        <UInput type="file" accept="image/*" class="mt-2" @change="uploadImage" />
      </div>

      <div>
        <span class="text-muted text-sm">详情（富文本）</span>
        <RichEditor v-model="form.content" class="mt-2" />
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

      <div class="flex gap-3 pt-2">
        <UButton color="primary" :loading="saving" @click="save">保存</UButton>
        <UButton color="neutral" variant="outline" @click="showForm = false">取消</UButton>
      </div>
    </div>
  </div>
</template>
