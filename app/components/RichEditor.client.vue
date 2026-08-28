<script setup lang="ts">
// WangEditor 封装（仅 dev 后台使用）
// 注意：本组件用 .client.vue 后缀，确保只在浏览器端打包/渲染。
// WangEditor 模块初始化会操作 window/navigator，若在 SSR（Node）端 import 会抛
// "Cannot set property navigator of #<Object> which has only a getter"。
// @ts-ignore 第三方包 CSS 副作用导入无类型声明，运行时由 Vite 处理
import '@wangeditor/editor/dist/css/style.css'
import { onBeforeUnmount, ref, shallowRef, watch, nextTick } from 'vue'
// @ts-ignore 第三方包 exports 缺 types 条件，运行时由 Vite 处理
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'

const props = defineProps<{ modelValue: string, uploadType?: 'news' | 'products' | 'assets', categoryId?: number | null }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()

// 本次编辑器实例会话中通过上传插入的内联图 URL，供父页在保存/取消时清理孤儿图
const sessionUploads = ref<string[]>([])
defineExpose({ getSessionUploads: () => sessionUploads.value })

// 上传地址：type 决定一级目录，categoryId（仅 products 用）决定二级按分类归集目录
const uploadServer = computed(() => {
  const base = `/api/admin/upload?type=${props.uploadType || 'news'}`
  return props.categoryId ? `${base}&categoryId=${props.categoryId}` : base
})
// 视频上传复用同一接口，追加 media=video 让后端放宽大小限制（图片 5MB / 视频 100MB）
const videoServer = computed(() => `${uploadServer.value}&media=video`)

const editorRef = shallowRef()
// 初始值直接取自 modelValue（编辑时父级已把 p.content 赋给 form.content 后再挂载本组件）
const valueHtml = ref(props.modelValue || '')

// 父级内容变化（如再次打开不同记录且组件被复用）时强制同步进编辑器
watch(
  () => props.modelValue,
  (html) => {
    const editor = editorRef.value
    const next = html || ''
    if (editor && editor.getHtml() !== next) editor.setHtml(next)
    valueHtml.value = next
  }
)

const toolbarConfig = {}

// WangEditor 图片上传配置：
// 1) server 指向后台上传接口（同域，浏览器会自动带登录 Cookie，无需 withCredentials）
// 2) 通过 ?type= 把上传落盘子目录传给后端（news/products/assets）
// 3) fieldName 必须与后端 formidable 解析的字段名一致（后端读 files.file）
// 4) 后端返回 { url }，与 WangEditor 默认的 { errno, data:[{url}] } 不一致，
//    故用 customInsert 自行解析并把 res.url 插入编辑器
const editorConfig = {
  placeholder: '请输入产品详情…',
  MENU_CONF: {
    uploadImage: {
      server: uploadServer.value,
      fieldName: 'file',
      maxFileSize: 5 * 1024 * 1024, // 5MB，与后端一致
      allowedFileTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
      // 接口返回 { url }，自定义插入逻辑
      customInsert(res: any, insertFn: (url: string, alt?: string, href?: string) => void) {
        if (res && res.url) {
          sessionUploads.value.push(res.url)
          insertFn(res.url, '', res.url)
        } else {
          throw new Error('上传成功但返回数据缺少 url')
        }
      },
      onError(err: any) {
        console.error('[RichEditor] 图片上传失败：', err)
      }
    },
    // 视频上传配置（WangEditor 默认 uploadVideo 字段名 wangeditor-uploaded-video，
    // 这里改用 fieldName:'file' 复用后端解析；后端 media=video 放行视频 MIME 并放宽大小）
    uploadVideo: {
      server: videoServer.value,
      fieldName: 'file',
      maxFileSize: 100 * 1024 * 1024, // 100MB，与后端 media=video 一致
      allowedFileTypes: ['video/mp4', 'video/webm', 'video/ogg'],
      // 后端返回 { url }，自定义插入逻辑（自定义插入函数名与图片同为 customInsert）
      customInsert(res: any, insertFn: (url: string) => void) {
        if (res && res.url) {
          sessionUploads.value.push(res.url)
          insertFn(res.url)
        } else {
          throw new Error('上传成功但返回数据缺少 url')
        }
      },
      onError(err: any) {
        console.error('[RichEditor] 视频上传失败：', err)
      }
    }
  }
}

function handleCreated(editor: any) {
  editorRef.value = editor
  // 分类变化（编辑时切换分类 / 创建时先选分类后上传）时，动态刷新上传地址
  watch(uploadServer, (url) => {
    const ed = editorRef.value
    if (!ed) return
    ed.getMenuConfig('uploadImage').server = url
    ed.getMenuConfig('uploadVideo').server = `${url}&media=video`
  })
  // 关键修复：编辑器创建后延迟一帧再注入内容，确保覆盖组件自身初始化，
  // 解决「编辑回显空白」问题（wangEditor 在 onCreated 同步 setHtml 有时不生效）。
  nextTick(() => {
    const init = props.modelValue || ''
    if (editor.getHtml() !== init) editor.setHtml(init)
  })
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
      style="height: 600px; overflow-y: auto"
    />
  </div>
</template>
