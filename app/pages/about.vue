<script setup lang="ts">
const { data: company } = await useAsyncData('about-company', () => $fetch('/api/company'))

const milestones = [
  { year: '2013', text: '公司成立于绍兴柯桥，专注纺织品贸易与进出口。' },
  { year: '2016', text: '构建广州中大、盛泽采购网络，完善供应链体系。' },
  { year: '2020', text: '形成面料、辅料、成品三大品类一站式服务能力。' },
  { year: '至今', text: '持续整合轻纺城生态资源，深化产需对接。' }
]
</script>

<template>
  <div class="pt-24 pb-20">
    <div class="max-w-7xl mx-auto px-6">
      <p class="section-eyebrow mb-3">ABOUT US</p>
      <h1 class="section-title mb-10">关于我们</h1>

      <section class="grid md:grid-cols-2 gap-12 items-center mb-20">
        <div>
          <h2 class="text-2xl font-semibold mb-4">{{ company?.name }}</h2>
          <p class="text-muted leading-relaxed">{{ company?.intro }}</p>
        </div>
        <img src="/uploads/home/company_img1.jpg" class="rounded-2xl border border-white/10" alt="" />
      </section>

      <!-- 发展历程 -->
      <section class="mb-20">
        <h2 class="section-title text-xl mb-8">发展历程</h2>
        <div class="grid md:grid-cols-4 gap-6">
          <div v-for="m in milestones" :key="m.year" class="glass p-6">
            <p class="text-2xl font-bold text-primary-cyan mb-2">{{ m.year }}</p>
            <p class="text-sm text-muted leading-relaxed">{{ m.text }}</p>
          </div>
        </div>
      </section>

      <!-- 联系方式 -->
      <section class="glass p-8">
        <h2 class="section-title text-xl mb-6">联系方式</h2>
        <div class="grid md:grid-cols-2 gap-8 text-muted">
          <div>
            <p class="whitespace-pre-line leading-relaxed">{{ company?.contact }}</p>
          </div>
          <div>
            <p class="mb-2"><span class="text-white">地址：</span>{{ company?.address }}</p>
            <div class="mt-4">
              <BaiduMap :height="'18rem'" />
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
