<script setup lang="ts">
// 全站错误页（404 / 500），深色主题，按错误 URL 的 /en 前缀匹配语言
import type { NuxtError } from '#app'
import { dict } from '~/utils/i18n'

const props = defineProps<{ error: NuxtError }>()

const isEn = computed(() => (props.error.url || '').startsWith('/en'))
const d = computed(() => dict(isEn.value ? 'en' : 'zh'))
const is404 = computed(() => props.error.statusCode === 404)
const homePath = computed(() => (isEn.value ? '/en' : '/'))
const { data: company } = await useCompany()

function back() {
  clearError({ redirect: homePath.value })
}

useHead({
  title: is404.value ? d.value.error.notFoundTitle : d.value.error.serverErrorTitle
})
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-ink-900 text-center px-6">
    <img v-if="company?.logo" :src="company.logo" class="h-14 w-14 rounded-xl mb-8" alt="logo" />
    <p class="text-7xl font-bold text-primary-cyan mb-4">{{ error.statusCode }}</p>
    <h1 class="text-2xl font-semibold mb-2">
      {{ is404 ? d.error.notFoundTitle : d.error.serverErrorTitle }}
    </h1>
    <p class="text-muted mb-8 max-w-md">
      {{ is404 ? d.error.notFoundDesc : d.error.serverErrorDesc }}
    </p>
    <button class="btn-primary" @click="back">{{ d.error.backHome }}</button>
  </div>
</template>
