<script setup lang="ts">
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const toast = useToast()
const apiHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined
const { data: company } = await useAsyncData('admin-company', () => $fetch('/api/admin/company', { headers: apiHeaders }))
const form = reactive({
  name: '',
  intro: '',
  contact: '',
  address: '',
  logo: '',
  icp: ''
})
// 首页统计数字（4 项，value 大数字 / label 说明，留空则不显示并回退默认）
const statsRows = reactive([
  { value: '', label: '' },
  { value: '', label: '' },
  { value: '', label: '' },
  { value: '', label: '' }
])
// 企业发展历程（year 年份 / text 描述，后台可编辑）
const milestoneRows = reactive([{ year: '', text: '' }])

function addMilestone() {
  if (milestoneRows.length >= 8) return
  milestoneRows.push({ year: '', text: '' })
}
function removeMilestone(i: number) {
  if (milestoneRows.length > 1) milestoneRows.splice(i, 1)
}

if (company.value) {
  Object.assign(form, {
    name: company.value.name || '',
    intro: company.value.intro || '',
    contact: company.value.contact || '',
    address: company.value.address || '',
    logo: company.value.logo || ''
  })
  const stats = (company.value.stats || []) as { value: string; label: string }[]
  stats.slice(0, 4).forEach((s, i) => {
    statsRows[i].value = s.value || ''
    statsRows[i].label = s.label || ''
  })
  const milestones = (company.value.milestones || []) as { year: string; text: string }[]
  if (milestones.length) {
    milestoneRows.length = 0
    milestones.slice(0, 8).forEach((m) => milestoneRows.push({ year: m.year || '', text: m.text || '' }))
  }
}

async function save() {
  const stats = statsRows.filter((s) => s.value.trim())
  const milestones = milestoneRows.filter((m) => m.year.trim() || m.text.trim())
  try {
    await $fetch('/api/admin/company', { method: 'POST', body: { ...form, stats, milestones } })
    toast.add({ title: '已保存', description: '请到「构建发布」重新生成静态站点', color: 'success' })
  } catch (err: any) {
    toast.add({ title: '保存失败', description: err?.data?.message || String(err), color: 'error' })
  }
}
</script>

<template>
  <div>
    <h1 class="text-2xl font-bold mb-8">企业信息</h1>
    <div class="glass p-6 max-w-4xl mx-auto space-y-4">
      <label class="block">
        <span class="text-muted text-sm">企业名称</span>
        <UInput v-model="form.name" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">简介</span>
        <UTextarea v-model="form.intro" :rows="4" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">联系方式（支持换行，每行一条：电话/邮箱/微信）</span>
        <UTextarea v-model="form.contact" :rows="3" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">地址</span>
        <UInput v-model="form.address" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">Logo 路径</span>
        <UInput v-model="form.logo" class="mt-1 w-full" />
      </label>
      <label class="block">
        <span class="text-muted text-sm">ICP 备案号（显示在页脚，留空不显示）</span>
        <UInput v-model="form.icp" placeholder="如：浙ICP备XXXXXXXX号" class="mt-1 w-full" />
      </label>

      <div class="border-t border-white/10 pt-4">
        <p class="text-muted text-sm mb-3">首页统计数字（4 项，留空回退默认）</p>
        <div class="space-y-2">
          <div v-for="(s, i) in statsRows" :key="i" class="grid grid-cols-2 gap-2">
            <UInput v-model="s.label" placeholder="说明，如 成立年份" />
            <UInput v-model="s.value" placeholder="大数字，如 2013" />
          </div>
        </div>
      </div>

      <div class="border-t border-white/10 pt-4">
        <div class="flex items-center justify-between">
          <p class="text-muted text-sm">发展历程（年份 + 描述，最多 8 条，展示在关于页）</p>
          <UButton color="neutral" variant="outline" size="sm" @click="addMilestone">+ 添加</UButton>
        </div>
        <div class="space-y-2">
          <div v-for="(m, i) in milestoneRows" :key="i" class="grid grid-cols-[8rem_1fr_auto] gap-2 items-center">
            <UInput v-model="m.year" placeholder="年份，如 2013" />
            <UInput v-model="m.text" placeholder="描述，如 公司成立于绍兴柯桥…" />
            <UButton color="neutral" variant="link" icon="i-lucide-trash" size="sm" aria-label="删除该条" @click="removeMilestone(i)" />
          </div>
        </div>
      </div>

      <UButton color="primary" @click="save">保存</UButton>
    </div>
  </div>
</template>
