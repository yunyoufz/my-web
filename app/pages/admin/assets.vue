<script setup lang="ts">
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
  showForm.value = true
}

async function uploadImage(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    const fd = new FormData()
    fd.append('file', file)
    const res: any = await $fetch('/api/admin/upload', { method: 'POST', body: fd })
    form.image = res.url
  } catch (err: any) {
    toast.add({ title: '上传失败', description: err?.data?.message || String(err), color: 'error' })
  }
}

async function save() {
  if (!form.image) {
    toast.add({ title: '请上传图片', color: 'error' })
    return
  }
  saving.value = true
  try {
    if (form.id) {
      await $fetch('/api/admin/assets', { method: 'PUT', body: { ...form } })
    } else {
      await $fetch('/api/admin/assets', { method: 'POST', body: { ...form, type: activeType.value } })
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
    <div class="flex items-center justify-between mb-8">
      <h1 class="text-2xl font-bold">资质与伙伴</h1>
      <UButton color="primary" @click="openCreate">+ 新增{{ TYPE_LABELS[activeType] }}</UButton>
    </div>

    <!-- 类型切换 -->
    <div class="flex gap-2 mb-6">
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

    <div v-if="!showForm" class="glass overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-white/5 text-muted">
          <tr>
            <th class="text-left p-3">图片</th>
            <th class="text-left p-3">名称</th>
            <th class="text-left p-3">链接</th>
            <th class="text-left p-3">排序</th>
            <th class="text-left p-3">状态</th>
            <th class="text-right p-3">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in list" :key="a.id" class="border-t border-white/5">
            <td class="p-3">
              <img :src="a.image" :alt="a.name" class="h-12 w-16 object-cover rounded-md border border-white/10" />
            </td>
            <td class="p-3">{{ a.name || '—' }}</td>
            <td class="p-3 text-muted max-w-[200px] truncate">{{ a.link || '—' }}</td>
            <td class="p-3 text-muted">{{ a.sort }}</td>
            <td class="p-3">
              <span :class="a.status ? 'text-primary-teal' : 'text-red-400'">{{ a.status ? '显示' : '隐藏' }}</span>
            </td>
            <td class="p-3 text-right space-x-2">
              <UButton color="primary" variant="link" size="sm" @click="openEdit(a)">编辑</UButton>
              <ConfirmDelete message="确定删除该条目吗？" @confirm="remove(a.id)" />
            </td>
          </tr>
          <tr v-if="!list.length">
            <td colspan="6" class="p-8 text-center text-muted">暂无{{ TYPE_LABELS[activeType] }}，点击右上角新增</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 表单 -->
    <div v-else class="glass p-6 space-y-4 max-w-4xl mx-auto">
      <label class="block">
        <span class="text-muted text-sm">名称（{{ TYPE_LABELS[activeType] }}名称，悬停/展示用）</span>
        <UInput v-model="form.name" placeholder="如：营业执照 / XX 服饰" class="mt-1 w-full" />
      </label>

      <div>
        <span class="text-muted text-sm">图片（必传）</span>
        <div class="flex items-center gap-3 mt-2">
          <img v-if="form.image" :src="form.image" class="h-20 w-28 object-cover rounded-lg border border-white/10" alt="image" />
          <UInput type="file" accept="image/*" @change="uploadImage" />
        </div>
      </div>

      <label class="block">
        <span class="text-muted text-sm">跳转链接（可选，留空点击查看大图）</span>
        <UInput v-model="form.link" placeholder="https://" class="mt-1 w-full" />
      </label>

      <div class="flex items-center gap-6">
        <label class="flex items-center gap-2 text-sm text-muted">
          <UCheckbox v-model="statusChecked" />
          显示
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
