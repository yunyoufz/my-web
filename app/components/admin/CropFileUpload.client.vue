<script setup lang="ts">
// 单图上传 + 上传即裁剪组件（客户端专用）
// 选图后弹出 CropImageModal 锁比例裁剪，确认后把裁剪结果 Blob 转成 File，
// 通过 v-model 回传给上层（useDeferredUpload 的 slot.file 直接接收，上传链路无需改动）。
import { ref, watch, onBeforeUnmount } from 'vue'
import CropImageModal from './CropImageModal.client.vue'

const props = withDefaults(defineProps<{
  modelValue: File | null
  aspect: number
  ratioLabel?: string
  label?: string
  outputType?: string
  quality?: number
  maxSize?: number
  accept?: string
  previewClass?: string
}>(), {
  ratioLabel: '',
  label: '图片',
  outputType: 'image/webp',
  quality: 0.9,
  maxSize: 1600,
  accept: 'image/*',
  previewClass: 'h-40 w-full',
})

const emit = defineEmits<{ 'update:modelValue': [File | null] }>()

const fileInput = ref<HTMLInputElement | null>(null)
const showCrop = ref(false)
const cropSrc = ref('')
const cropFileName = ref('')
const previewUrl = ref('')
let objectUrls: string[] = []

function revokeAll() {
  objectUrls.forEach((u) => URL.revokeObjectURL(u))
  objectUrls = []
}

function setPreview(file: File | null) {
  revokeAll()
  if (file) {
    const u = URL.createObjectURL(file)
    previewUrl.value = u
    objectUrls.push(u)
  } else {
    previewUrl.value = ''
  }
}

watch(() => props.modelValue, (f) => setPreview(f), { immediate: true })
onBeforeUnmount(revokeAll)

function pick() {
  fileInput.value?.click()
}

function onSelect(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // 允许重复选择同一文件
  if (!file) return
  cropFileName.value = file.name
  cropSrc.value = URL.createObjectURL(file)
  showCrop.value = true
}

function renameToType(name: string, type: string) {
  const base = name.replace(/\.[^./\\]+$/, '') || 'image'
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg'
  return `${base}.${ext}`
}

function onCropConfirm(blob: Blob) {
  const name = renameToType(cropFileName.value, props.outputType)
  const cropped = new File([blob], name, { type: blob.type || props.outputType })
  emit('update:modelValue', cropped)
  finishCrop()
}

function onCropCancel() {
  finishCrop()
}

function finishCrop() {
  if (cropSrc.value) URL.revokeObjectURL(cropSrc.value)
  cropSrc.value = ''
  cropFileName.value = ''
  showCrop.value = false
}

function remove() {
  emit('update:modelValue', null)
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <input ref="fileInput" type="file" :accept="accept" class="hidden" @change="onSelect" />
    <div v-if="previewUrl" class="relative inline-block w-fit">
      <img :src="previewUrl" :class="['object-cover rounded-lg border border-default', previewClass]" />
      <div class="absolute right-2 top-2 flex gap-1">
        <UButton icon="i-lucide-refresh-cw" size="xs" variant="solid" @click="pick">重裁</UButton>
        <UButton icon="i-lucide-trash-2" size="xs" color="error" variant="solid" @click="remove">删除</UButton>
      </div>
    </div>
    <UButton v-else icon="i-lucide-image-plus" variant="soft" @click="pick">
      选择{{ label }}
    </UButton>
    <p v-if="ratioLabel" class="text-xs text-muted">建议比例 {{ ratioLabel }}，可在弹窗内调整裁剪区域</p>

    <CropImageModal
      v-model:open="showCrop"
      :src="cropSrc"
      :aspect="aspect"
      :output-type="outputType"
      :quality="quality"
      :max-size="maxSize"
      :title="`裁剪${label}`"
      @confirm="onCropConfirm"
      @cancel="onCropCancel"
    />
  </div>
</template>
