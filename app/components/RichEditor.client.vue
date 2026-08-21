<script setup lang="ts">
// WangEditor 封装（仅 dev 后台使用）
// 注意：本组件用 .client.vue 后缀，确保只在浏览器端打包/渲染。
// WangEditor 模块初始化会操作 window/navigator，若在 SSR（Node）端 import 会抛
// "Cannot set property navigator of #<Object> which has only a getter"。
// @ts-ignore 第三方包 CSS 副作用导入无类型声明，运行时由 Vite 处理
import '@wangeditor/editor/dist/css/style.css'
import { onBeforeUnmount, ref, shallowRef } from 'vue'
// @ts-ignore 第三方包 exports 缺 types 条件，运行时由 Vite 处理
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'

const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()

const editorRef = shallowRef()
const valueHtml = ref(props.modelValue)

const toolbarConfig = {}
const editorConfig = { placeholder: '请输入产品详情…' }

function handleCreated(editor: any) {
  editorRef.value = editor
}
function handleChange(editor: any) {
  emit('update:modelValue', editor.getHtml())
}

onBeforeUnmount(() => {
  editorRef.value?.destroy()
})
</script>

<template>
  <div class="border border-white/15 rounded-xl overflow-hidden bg-white/5">
    <Toolbar :editor="editorRef" :defaultConfig="toolbarConfig" class="border-b border-white/10" />
    <Editor
      v-model="valueHtml"
      :defaultConfig="editorConfig"
      @onCreated="handleCreated"
      @onChange="handleChange"
      style="height: 360px; overflow-y: auto"
    />
  </div>
</template>
