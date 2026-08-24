<script setup lang="ts">
// 返回顶部按钮：滚动超过 600px 出现，玻璃拟态风格
const show = ref(false)

function onScroll() {
  show.value = window.scrollY > 600
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onUnmounted(() => window.removeEventListener('scroll', onScroll))

function toTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <Transition name="fade">
    <button
      v-if="show"
      aria-label="返回顶部"
      class="fixed bottom-8 right-6 z-50 w-11 h-11 rounded-full glass flex items-center justify-center text-muted hover:text-primary-cyan hover:shadow-glow transition-all"
      @click="toTop"
    >
      <UIcon name="i-lucide-arrow-up" class="w-5 h-5" />
    </button>
  </Transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
