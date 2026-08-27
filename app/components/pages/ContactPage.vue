<script setup lang="ts">
// 联系我们（中英共用）：联系信息 + 地图 + 在线留言（腾讯文档表单外链 + 微信二维码）
// 询盘数据在腾讯文档后台收集，不经过本站数据库
const { t } = useSiteI18n()
const route = useRoute()

const { data: company } = await useCompany()

// 腾讯文档需求收集表单：后台可配（company.docFormUrl），留空则不显示按钮
const docFormUrl = computed(() => company.value?.docFormUrl || '')

// 把联系方式多行文本拆成行，按关键词配图标
const contactLines = computed(() => {
  const text = company.value?.contact || ''
  return text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((line) => ({
      icon: /电话|phone|tel/i.test(line)
        ? 'i-lucide-phone'
        : /邮箱|mail|@/i.test(line)
          ? 'i-lucide-mail'
          : /微信|weixin|wechat/i.test(line)
            ? 'i-lucide-message-circle'
            : 'i-lucide-info',
      text: line
    }))
})

usePageSeo({
  title: t.value.contact.title,
  description: (company.value?.seoContact as string) || '',
  canonicalPath: route.path,
  ogImage: company.value?.wechatQr || ''
})
</script>

<template>
  <div class="pt-24 pb-20">
    <div class="max-w-7xl mx-auto px-6">
      <p class="section-eyebrow mb-3">{{ t.contact.eyebrow }}</p>
      <h1 class="section-title mb-10">{{ t.contact.title }}</h1>

      <div class="grid md:grid-cols-2 gap-8">
        <!-- 左：联系信息 + 地图 -->
        <div class="glass p-8">
          <h2 class="text-lg font-semibold mb-6">{{ t.contact.infoTitle }}</h2>
          <ul class="space-y-4 text-sm">
            <li v-for="(l, i) in contactLines" :key="i" class="flex items-start gap-3">
              <UIcon :name="l.icon" class="w-5 h-5 mt-0.5 text-primary-cyan shrink-0" />
              <span class="text-muted leading-relaxed">{{ l.text }}</span>
            </li>
            <li class="flex items-start gap-3">
              <UIcon name="i-lucide-map-pin" class="w-5 h-5 mt-0.5 text-primary-cyan shrink-0" />
              <span class="text-muted leading-relaxed">{{ company?.address }}</span>
            </li>
          </ul>
          <div class="mt-6 rounded-xl overflow-hidden border border-white/10">
            <BaiduMap :height="'16rem'" :title="company?.name || ''" :address="company?.address || ''" :city="company?.city || ''" />
          </div>
        </div>

        <!-- 右：在线留言（腾讯文档 + 微信二维码） -->
        <div class="glass p-8 flex flex-col items-center text-center">
          <h2 class="text-lg font-semibold mb-2">{{ t.contact.inquiryTitle }}</h2>
          <p class="text-sm text-muted mb-8">{{ t.contact.inquiryDesc }}</p>

          <a v-if="docFormUrl" :href="docFormUrl" target="_blank" rel="noopener" class="btn-primary w-full max-w-xs">
            <UIcon name="i-lucide-file-text" class="w-5 h-5 mr-2" />
            {{ t.contact.tencentBtn }}
          </a>

          <div class="w-16 h-px bg-white/10 my-8"></div>

          <template v-if="company?.wechatQr">
            <img
              :src="company.wechatQr"
              :alt="t.contact.wechatTitle"
              class="w-44 h-44 object-contain rounded-xl border border-white/10 bg-white/5 p-2"
              loading="lazy"
              decoding="async"
            />
            <p class="font-semibold mt-4">{{ t.contact.wechatTitle }}</p>
            <p class="text-sm text-muted mt-1">{{ t.contact.wechatDesc }}</p>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
