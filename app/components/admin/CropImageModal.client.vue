<script setup lang="ts">
// 通用图片裁剪对话框（客户端专用，依赖 canvas，禁止 SSR）
// 基于 vue-advanced-cropper 2.8.9：
//   - 固定比例：<Cropper :stencil-props="{ aspectRatio }" />
//   - 导出：cropper.getResult().canvas.toBlob(blob => ..., type, quality)
//   - 尺寸上限：<Cropper :canvas="{ maxWidth, maxHeight }" />（保持比例）
// 文档来源：https://advanced-cropper.github.io/vue-advanced-cropper/guides/recipes.html
import { ref, computed } from 'vue'
import { Cropper } from 'vue-advanced-cropper'
import 'vue-advanced-cropper/dist/style.css'

const props = withDefaults(defineProps<{
  open: boolean
  src: string
  aspect: number
  title?: string
  outputType?: string
  quality?: number
  maxSize?: number
}>(), {
  title: '裁剪图片',
  outputType: 'image/webp',
  quality: 0.9,
  maxSize: 1600,
})

const emit = defineEmits<{
  'update:open': [boolean]
  confirm: [Blob]
  cancel: []
}>()

const cropperRef = ref<any>(null)

const openModel = computed({
  get: () => props.open,
  set: (v: boolean) => emit('update:open', v),
})

function close() {
  openModel.value = false
}

function onConfirm() {
  const cropper = cropperRef.value
  if (!cropper) return
  const { canvas } = cropper.getResult()
  if (!canvas) return
  canvas.toBlob(
    (blob: Blob | null) => {
      if (blob) emit('confirm', blob)
      close()
    },
    props.outputType,
    props.quality,
  )
}

function onCancel() {
  emit('cancel')
  close()
}
</script>

<template>
  <UModal v-model:open="openModel" :title="title" :ui="{ content: 'max-w-3xl' }">
    <template #body>
      <div class="h-[55vh] w-full overflow-hidden rounded-lg bg-black/90">
        <Cropper
          v-if="src"
          ref="cropperRef"
          :src="src"
          :stencil-props="{ aspectRatio: aspect }"
          :canvas="{ maxWidth: maxSize, maxHeight: maxSize }"
          image-restriction="fit"
          class="h-full w-full"
        />
      </div>
      <div class="mt-4 flex justify-end gap-2">
        <UButton variant="ghost" @click="onCancel">取消</UButton>
        <UButton @click="onConfirm">确认裁剪</UButton>
      </div>
    </template>
  </UModal>
</template>
