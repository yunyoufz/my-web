<script setup lang="ts">
definePageMeta({ middleware: 'admin-only', layout: 'admin' })

const building = ref(false)
const result = ref<{ ok: boolean; log: string } | null>(null)

async function runBuild() {
  building.value = true
  result.value = null
  try {
    const res: any = await $fetch('/api/admin/build', { method: 'POST' })
    result.value = { ok: res.ok, log: res.log }
  } catch (e: any) {
    result.value = { ok: false, log: e.data?.log || e.message }
  } finally {
    building.value = false
  }
}
</script>

<template>
  <div class="p-8">
    <h1 class="text-2xl font-bold">构建发布</h1>
    <div class="glass p-6 max-w-4xl mx-auto">
      <p class="text-muted mb-4">
        点击构建将触发 <code class="text-primary-cyan">pnpm generate</code>，把当前内容生成为纯静态文件至 <code class="text-primary-cyan">.output/public</code>。
        构建完成后，若已配置 <code class="text-primary-cyan">DEPLOY_PATH</code> 则自动复制到该 nginx 静态根；否则由运维将 <code class="text-primary-cyan">.output/public</code> 拷贝到静态服务器即可。
      </p>
      <UButton color="primary" :loading="building" @click="runBuild">
        {{ building ? '构建中…' : '开始构建' }}
      </UButton>

      <pre v-if="result" class="mt-6 p-4 rounded-lg bg-ink-900/80 border border-white/10 text-xs text-muted whitespace-pre-wrap max-h-80 overflow-auto">
{{ result.ok ? '✅ 构建成功\n' : '❌ 构建失败\n' }}{{ result.log }}</pre>
    </div>
  </div>
</template>
