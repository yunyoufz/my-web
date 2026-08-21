<script setup lang="ts">
interface Banner { image: string; title: string; link: string }
const props = defineProps<{ banners: Banner[] }>()
const active = ref(0)
let timer: any

function start() {
  stop()
  timer = setInterval(() => {
    active.value = (active.value + 1) % Math.max(props.banners.length, 1)
  }, 5000)
}
function stop() {
  if (timer) clearInterval(timer)
}
onMounted(start)
onBeforeUnmount(stop)
</script>

<template>
  <section class="relative h-[78vh] min-h-[520px] overflow-hidden">
    <template v-for="(b, i) in banners" :key="i">
      <div
        class="absolute inset-0 transition-opacity duration-1000"
        :class="i === active ? 'opacity-100' : 'opacity-0'"
      >
        <img :src="b.image" class="w-full h-full object-cover" alt="" />
        <div class="absolute inset-0 bg-linear-to-r from-ink-900/90 via-ink-900/50 to-transparent" />
      </div>
    </template>

    <!-- 文案层 -->
    <div class="relative z-10 max-w-7xl mx-auto px-6 h-full flex flex-col justify-center">
      <p class="section-eyebrow mb-4 animate-float-slow">YUNYOU TEXTILE · 柯桥轻纺城</p>
      <h1 class="text-4xl md:text-6xl font-bold max-w-2xl leading-tight">
        {{ banners[active]?.title || '全球纺织供应链服务商' }}
      </h1>
      <p class="mt-6 max-w-xl text-muted text-lg">
        面料 · 辅料 · 成品一站式供应，依托中国轻纺城产业集群，提供找样、代购、验布、跟单全流程服务。
      </p>
      <div class="mt-8 flex gap-4">
        <NuxtLink to="/products" class="btn-primary">浏览产品</NuxtLink>
        <NuxtLink to="/about" class="px-6 py-3 rounded-xl border border-white/15 text-white hover:border-primary-cyan/50 transition">
          了解我们
        </NuxtLink>
      </div>
    </div>

    <!-- 指示点 -->
    <div class="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex gap-2">
      <button
        v-for="(b, i) in banners"
        :key="i"
        class="w-2.5 h-2.5 rounded-full transition-all"
        :class="i === active ? 'bg-primary-cyan w-8' : 'bg-white/30'"
        @click="active = i"
      />
    </div>
  </section>
</template>
