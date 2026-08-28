<script setup lang="ts">
import CropFileUpload from '~/components/admin/CropFileUpload.client.vue'
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const toast = useToast()
const apiHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined
const { data: company } = await useAsyncData('admin-company', () => $fetch('/api/admin/company', { headers: apiHeaders }))
const form = reactive({
  name: '',
  nameEn: '',
  intro: '',
  contact: '',
  address: '',
  city: '',
  logo: '',
  icp: '',
  // 关于页配图 / 微信二维码 / 腾讯文档表单链接
  aboutImage: '',
  wechatQr: '',
  docFormUrl: '',
  // Hero 主视觉文案
  heroEyebrow: '',
  heroSubtitle: '',
  heroDefaultTitle: '',
  // SEO 描述（单语中文，留空则不输出 meta description）
  seoAbout: '',
  seoHome: '',
  seoContact: '',
  seoProducts: '',
  seoNews: '',
  seoNewsDetail: ''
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
// 首页核心优势（后台可编辑，留空回退前端默认）
const advantageRows = reactive([{ icon: '', title: '', desc: '' }])

function addMilestone() {
  if (milestoneRows.length >= 8) return
  milestoneRows.push({ year: '', text: '' })
}
function removeMilestone(i: number) {
  if (milestoneRows.length > 1) milestoneRows.splice(i, 1)
}
function addAdvantage() {
  if (advantageRows.length >= 8) return
  advantageRows.push({ icon: '', title: '', desc: '' })
}
function removeAdvantage(i: number) {
  if (advantageRows.length > 1) advantageRows.splice(i, 1)
}

// 图片字段（Logo / 关于页配图 / 微信二维码）统一走共享 composable：
// 选图仅暂存 + blob 预览，保存时才真正上传，被替换/清空的旧文件保存后才物理删除（防垃圾）
const du = useDeferredUpload()
const logo = du.register('logo', { type: 'company', get: () => form.logo, set: (v) => (form.logo = v) })
const aboutImage = du.register('aboutImage', { type: 'company', get: () => form.aboutImage, set: (v) => (form.aboutImage = v) })
const wechatQr = du.register('wechatQr', { type: 'company', get: () => form.wechatQr, set: (v) => (form.wechatQr = v) })

// 选图即由 UFileUpload 自带预览（v-model 绑 slot.file）；编辑回显用 slot.edit(url) 把已存图 fetch 成 File 喂给组件

function fillForm(c: any) {
  if (!c) return
  Object.assign(form, {
    name: c.name || '',
    nameEn: c.nameEn || '',
    intro: c.intro || '',
    contact: c.contact || '',
    address: c.address || '',
    city: c.city || '',
    logo: c.logo || '',
    icp: c.icp || '',
    aboutImage: c.aboutImage || '',
    wechatQr: c.wechatQr || '',
    docFormUrl: c.docFormUrl || '',
    heroEyebrow: c.heroEyebrow || '',
    heroSubtitle: c.heroSubtitle || '',
    heroDefaultTitle: c.heroDefaultTitle || '',
    seoAbout: c.seoAbout || '',
    seoHome: c.seoHome || '',
    seoContact: c.seoContact || '',
    seoProducts: c.seoProducts || '',
    seoNews: c.seoNews || '',
    seoNewsDetail: c.seoNewsDetail || ''
  })
  const stats = (c.stats || []) as { value: string; label: string }[]
  stats.slice(0, 4).forEach((s, i) => {
    const row = statsRows[i]
    if (row) {
      row.value = s.value || ''
      row.label = s.label || ''
    }
  })
  const milestones = (c.milestones || []) as { year: string; text: string }[]
  if (milestones.length) {
    milestoneRows.length = 0
    milestones.slice(0, 8).forEach((m) => milestoneRows.push({ year: m.year || '', text: m.text || '' }))
  }
  const advantages = (c.advantages || []) as { icon: string; title: string; desc: string }[]
  if (advantages.length) {
    advantageRows.length = 0
    advantages.slice(0, 6).forEach((a) => advantageRows.push({ icon: a.icon || '', title: a.title || '', desc: a.desc || '' }))
  }
  // 编辑回显企业图片：把已存 URL fetch 成 File，交给 UFileUpload 自带预览
  logo.edit(form.logo)
  aboutImage.edit(form.aboutImage)
  wechatQr.edit(form.wechatQr)
}

if (company.value) fillForm(company.value)
watch(company, (c) => fillForm(c), { immediate: true })

async function save() {
  const stats = statsRows.filter((s) => s.value.trim())
  const milestones = milestoneRows.filter((m) => m.year.trim() || m.text.trim())
  const advantages = advantageRows
    .filter((a) => a.title.trim() || a.desc.trim())
    .map((a) => ({ icon: a.icon.trim(), title: a.title.trim(), desc: a.desc.trim() }))
  try {
    // 1) 先把选中的文件真正上传到服务器（未点保存不会落盘，避免垃圾文件）
    await du.uploadAll(apiHeaders)
    // 2) 保存企业信息
    await $fetch('/api/admin/company', {
      method: 'POST',
      body: { ...form, stats, milestones, advantages }
    })
    // 3) 保存成功后才物理删除被替换/清空的旧图片，避免产生垃圾数据
    await du.flushDeletes(apiHeaders)
    toast.add({ title: '已保存', description: '请到「构建发布」重新生成静态站点', color: 'success' })
  } catch (err: any) {
    toast.add({ title: '保存失败', description: err?.data?.message || String(err), color: 'error' })
  }
}
</script>

<template>
  <div>
    <!-- 标题区：Nuxt UI UPageHeader，粘性贴顶 + 横向撑满内容区 -->
    <UPageHeader
      title="企业信息"
      :ui="{ root: 'sticky top-0 py-4 z-30 bg-default/95 backdrop-blur border-b border-default', container: 'py-0 px-8' }"
    />

    <UContainer class="pb-24">
      <UCard>
        <UTabs :default-value="'base'" :items="[
          { label: '基础信息', value: 'base', slot: 'base', icon: 'i-lucide-building-2' },
          { label: '图片素材', value: 'media', slot: 'media', icon: 'i-lucide-image' },
          { label: '首页配置', value: 'home', slot: 'home', icon: 'i-lucide-layout-dashboard' },
          { label: 'SEO', value: 'seo', slot: 'seo', icon: 'i-lucide-search' }
        ]">
          <!-- 基础信息 -->
          <template #base>
            <div class="space-y-5 py-4">
              <label class="block">
                <span class="text-muted text-sm">企业名称</span>
                <UInput v-model="form.name" class="mt-1 w-full" />
              </label>
              <label class="block">
                <span class="text-muted text-sm">英文品牌名（英文站点 / JSON-LD 使用，留空则回退中文名）</span>
                <UInput v-model="form.nameEn" class="mt-1 w-full" />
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
                <span class="text-muted text-sm">地图城市（百度地图定位用，如 绍兴市）</span>
                <UInput v-model="form.city" class="mt-1 w-full" />
              </label>
              <div class="block">
                <span class="text-muted text-sm">Logo</span>
                <div class="mt-1">
                  <UFileUpload
                    v-model="logo.file"
                    accept="image/*"
                    class="w-96 mx-auto"
                    :ui="{ file: 'relative p-0 h-auto', fileLeadingAvatar: 'w-full h-auto object-contain! rounded-lg' }"
                  />
                </div>
              </div>
              <label class="block">
                <span class="text-muted text-sm">ICP 备案号（显示在页脚，留空不显示）</span>
                <UInput v-model="form.icp" placeholder="如：浙ICP备XXXXXXXX号" class="mt-1 w-full" />
              </label>
            </div>
          </template>

          <!-- 图片素材 -->
          <template #media>
            <div class="space-y-6 py-4">
              <div class="block">
                <span class="text-muted text-sm">关于页配图</span>
                <div class="mt-1">
                  <CropFileUpload
                    v-model="aboutImage.file"
                    :aspect="16/9"
                    ratio-label="16:9"
                    label="关于页配图"
                    preview-class="aspect-[16/9] w-full"
                    :max-size="1600"
                  />
                </div>
              </div>
              <div class="block">
                <span class="text-muted text-sm">微信二维码（联系页展示）</span>
                <div class="mt-1">
                  <UFileUpload
                    v-model="wechatQr.file"
                    accept="image/*"
                    class="w-40"
                    :ui="{ file: 'relative p-0 h-auto', fileLeadingAvatar: 'w-full h-auto object-contain! rounded-lg' }"
                  />
                </div>
              </div>
              <label class="block">
                <span class="text-muted text-sm">腾讯文档表单链接（联系页「在线留言」按钮跳转，留空则隐藏按钮）</span>
                <UInput v-model="form.docFormUrl" class="mt-1 w-full" placeholder="https://docs.qq.com/..." />
              </label>
            </div>
          </template>

          <!-- 首页配置 -->
          <template #home>
            <div class="space-y-6 py-4">
              <div>
                <p class="text-muted text-sm font-medium mb-3">首页 Hero 主视觉文案（留空则不展示）</p>
                <div class="grid sm:grid-cols-3 gap-3">
                  <label class="block">
                    <span class="text-muted text-sm">上方小标题 eyebrow</span>
                    <UInput v-model="form.heroEyebrow" class="mt-1 w-full" />
                  </label>
                  <label class="block">
                    <span class="text-muted text-sm">副标题 subtitle</span>
                    <UInput v-model="form.heroSubtitle" class="mt-1 w-full" />
                  </label>
                  <label class="block">
                    <span class="text-muted text-sm">无轮播时默认大标题</span>
                    <UInput v-model="form.heroDefaultTitle" class="mt-1 w-full" />
                  </label>
                </div>
              </div>

              <div class="border-t border-white/10 pt-5">
                <div class="flex items-center justify-between mb-3">
                  <p class="text-muted text-sm font-medium">首页核心优势（最多 8 项，留空不展示）</p>
                  <UButton color="neutral" variant="outline" size="sm" :disabled="advantageRows.length >= 8" @click="addAdvantage">+ 添加</UButton>
                </div>
                <div class="space-y-2">
                  <div v-for="(a, i) in advantageRows" :key="i" class="grid grid-cols-[10rem_1fr_1fr_auto] gap-2 items-center">
                    <UInput v-model="a.icon" placeholder="图标，如 i-lucide-shield-check" />
                    <UInput v-model="a.title" placeholder="标题" />
                    <UInput v-model="a.desc" placeholder="描述" />
                    <UButton color="neutral" variant="link" icon="i-lucide-trash" size="sm" aria-label="删除该条" @click="removeAdvantage(i)" />
                  </div>
                </div>
              </div>

              <div class="border-t border-white/10 pt-5">
                <p class="text-muted text-sm font-medium mb-3">首页统计数字（4 项，留空不展示）</p>
                <div class="space-y-2">
                  <div v-for="(s, i) in statsRows" :key="i" class="grid grid-cols-2 gap-2">
                    <UInput v-model="s.label" placeholder="说明，如 成立年份" />
                    <UInput v-model="s.value" placeholder="大数字，如 2013" />
                  </div>
                </div>
              </div>

              <div class="border-t border-white/10 pt-5">
                <div class="flex items-center justify-between mb-3">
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
            </div>
          </template>

          <!-- SEO -->
          <template #seo>
            <div class="space-y-5 py-4">
              <p class="text-muted text-sm font-medium">SEO 描述（单语中文，留空则不输出 meta description）</p>
              <label class="block">
                <span class="text-muted text-sm">关于页 description</span>
                <UTextarea v-model="form.seoAbout" :rows="2" class="mt-1 w-full" />
              </label>
              <label class="block">
                <span class="text-muted text-sm">首页 description</span>
                <UTextarea v-model="form.seoHome" :rows="2" class="mt-1 w-full" />
              </label>
              <label class="block">
                <span class="text-muted text-sm">联系页 description</span>
                <UTextarea v-model="form.seoContact" :rows="2" class="mt-1 w-full" />
              </label>
              <label class="block">
                <span class="text-muted text-sm">产品列表页 description</span>
                <UTextarea v-model="form.seoProducts" :rows="2" class="mt-1 w-full" />
              </label>
              <label class="block">
                <span class="text-muted text-sm">新闻列表页 description</span>
                <UTextarea v-model="form.seoNews" :rows="2" class="mt-1 w-full" />
              </label>
              <label class="block">
                <span class="text-muted text-sm">新闻详情页 description 兜底</span>
                <UTextarea v-model="form.seoNewsDetail" :rows="2" class="mt-1 w-full" />
              </label>
            </div>
          </template>
        </UTabs>
      </UCard>
    </UContainer>

    <!-- 底部固定操作栏：醒目加大、横向撑满内容区、贴底 -->
    <UCard
      :ui="{ root: 'sticky bottom-0 z-30 bg-default/95 backdrop-blur border-t border-default', body: 'sm:p-4' }"
    >
      <div class="flex justify-end">
        <UButton color="primary" size="lg" class="px-10 text-base" @click="save">保存</UButton>
      </div>
    </UCard>
  </div>
</template>
