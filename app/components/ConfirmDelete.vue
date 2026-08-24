<script setup lang="ts">
// 内联二次确认删除按钮：点击「删除」弹出旁边气泡，确认后才触发 confirm 事件
defineProps<{ message?: string; confirmText?: string }>()
const emit = defineEmits<{ (e: 'confirm'): void }>()

const open = ref(false)
function ok() {
  open.value = false
  emit('confirm')
}
</script>

<template>
  <UPopover v-model:open="open" :ui="{ content: 'w-56' }">
    <UButton color="error" variant="link" size="sm">删除</UButton>
    <template #content>
      <div class="p-3">
        <p class="flex items-start gap-2 text-sm text-muted leading-relaxed mb-3">
          <UIcon name="i-lucide-triangle-alert" class="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          {{ message || '确定删除吗？删除后不可恢复。' }}
        </p>
        <div class="flex justify-end gap-2">
          <UButton size="xs" color="neutral" variant="outline" @click="open = false">取消</UButton>
          <UButton size="xs" color="error" @click="ok">{{ confirmText || '删除' }}</UButton>
        </div>
      </div>
    </template>
  </UPopover>
</template>
