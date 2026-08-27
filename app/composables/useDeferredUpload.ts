// 统一的「选图暂存 + blob 预览 + 保存才真正上传 + 删旧文件」方案
// 解决原先「选完即上传」在未保存/离开时产生的磁盘孤儿垃圾，以及编辑换图不删旧文件的隐患。
// - useDeferredUpload：单图字段（logo / 配图 / 二维码 / 封面 / 轮播 / 资质图）
// - useDeferredImageList：多图字段（产品图集）
// - cleanupRichTextImages / cleanupOrphans：富文本（WangEditor）内联图的差异删除

import { reactive, watch, onBeforeUnmount } from 'vue'

// 客户端删除已上传文件（复用后端 /api/admin/upload-delete，自带 public/uploads 边界校验）
export async function deleteUploadFile(url: string, headers?: any) {
  if (!url || !url.startsWith('/uploads/')) return
  try {
    await $fetch('/api/admin/upload-delete', { method: 'POST', body: { url }, headers })
  } catch (e) {
    console.error('[deferred] 删除图片失败：', url, e)
  }
}

// 从一段或多段 HTML 中提取 /uploads/... 引用并去重
export function collectUploadPaths(...contents: string[]): string[] {
  const set = new Set<string>()
  for (const c of contents) {
    if (!c) continue
    const matched = c.match(/\/uploads\/[^\s"'<>)]+/g) || []
    matched.forEach((p) => set.add(p))
  }
  return Array.from(set)
}

interface SlotOpts {
  type: string
  get: () => string
  set: (url: string) => void
  query?: () => Record<string, string>
}

export function useDeferredUpload() {
  const slots: Record<string, SlotOpts> = {}
  // 每个字段运行时状态：file=组件 v-model 的 File（也是自带预览的数据源）；savedUrl=编辑时已存在的服务端图（保存时不重传）；oldUrl=被替换/清空待删
  const state = reactive<Record<string, { file: any, savedUrl: string, oldUrl: string, _fromEdit: boolean }>>({})

  function register(key: string, opts: SlotOpts) {
    slots[key] = opts
    // 用 reactive 子对象当 v-model 载体：模板里 logo.file 会自动解包、赋值写回，比嵌套 computed ref 更稳
    const s = reactive<{ file: any, savedUrl: string, oldUrl: string, _fromEdit: boolean }>({
      file: undefined,
      savedUrl: '',
      oldUrl: '',
      _fromEdit: false
    })
    state[key] = s

    // 编辑时回显已存图片：fetch 成 File 交给组件预览；标记 savedUrl 避免保存时重复上传/误删
    async function edit(url: string) {
      if (!url || import.meta.server) return
      try {
        const res = await fetch(url)
        const blob = await res.blob()
        const name = decodeURIComponent((url.split('/').pop() || 'image.png').split('?')[0] || 'image.png')
        s._fromEdit = true
        s.savedUrl = url
        s.file = new File([blob], name, { type: blob.type || 'image/png' })
      } catch (e) {
        console.error('[deferred] 加载已存图片失败：', url, e)
      }
    }

    // 手动清空（组件自带删除会自动把 file 置 undefined 触发下方 watch）
    function clear() {
      s.file = undefined
      s.savedUrl = ''
      opts.set('')
    }

    // v-model 变化统一处理：新增文件→标记旧 url 待删；清空→捕获待删
    watch(() => s.file, (f) => {
      if (!f) {
        s.oldUrl = s.oldUrl || s.savedUrl || opts.get() || ''
        s.savedUrl = ''
        opts.set('')
        return
      }
      if (s._fromEdit) {
        s._fromEdit = false // 编辑回显的图：保留 savedUrl，不视为待删
      } else {
        s.savedUrl = ''
        if (opts.get()) s.oldUrl = opts.get()
      }
    })

    // 返回 reactive 子对象本身（含 file 属性）+ edit/clear 方法，模板直接 v-model="logo.file"
    return Object.assign(s, { edit, clear })
  }

  // 保存时：已存/已上传的图（savedUrl）直接复用 URL，仅新选的 File 才真正上传
  // 注意：上传成功后只把 url 记进 savedUrl，绝不在此把 s.file 置 undefined ——
  // 否则会异步触发 watch(s.file) 把 opts（form 字段）清空，导致保存时 form 里是空字符串、图片看似"没保存"。
  async function uploadAll(headers?: any) {
    for (const key of Object.keys(state)) {
      const s = state[key]!
      const slot = slots[key]!
      // 已上传成功或编辑回显的图：URL 已存在，直接写回、不重复上传
      if (s.savedUrl) {
        slot.set(s.savedUrl)
        continue
      }
      let file = s.file
      if (Array.isArray(file)) file = file[0]
      if (!file) continue
      const fd = new FormData()
      fd.append('file', file)
      const q = new URLSearchParams({ type: slot.type })
      const extra = slot.query?.()
      if (extra) for (const [k, v] of Object.entries(extra)) q.set(k, v)
      const res: any = await $fetch(`/api/admin/upload?${q.toString()}`, { method: 'POST', body: fd, headers })
      slot.set(res.url)
      s.savedUrl = res.url // 标记已上传，避免下次保存重复上传、也避免 watch 误清空
    }
  }

  // 保存成功后：删除被替换/清空的旧文件（凡不在当前字段值里的旧 url 都删）
  async function flushDeletes(headers?: any) {
    const keep = new Set<string>()
    for (const key of Object.keys(slots)) {
      const v = slots[key]!.get()
      if (v) keep.add(v)
    }
    const toDelete = Object.values(state).map((s) => s.oldUrl).filter((u) => u && !keep.has(u))
    for (const key of Object.keys(state)) state[key]!.oldUrl = ''
    for (const url of toDelete) await deleteUploadFile(url, headers)
  }

  return { register, uploadAll, flushDeletes }
}

interface ListOpts {
  type: string
  get: () => string[]
  set: (v: string[]) => void
  query?: () => Record<string, string>
}

// 多图字段（产品图集）：保存才上传新增图，删除时已移除的图物理删旧
export function useDeferredImageList(opts: ListOpts) {
  const pending = reactive<{ file: File; preview: string }[]>([])
  const removed = new Set<string>()

  const previewItems = computed(() => [
    ...opts.get().filter((u) => !removed.has(u)).map((u) => ({ src: u, saved: true, index: -1 })),
    ...pending.map((p, idx) => ({ src: p.preview, saved: false, index: idx }))
  ])

  function add(file: File | null | undefined) {
    if (!file) return
    pending.push({ file, preview: URL.createObjectURL(file) })
  }
  function removeSaved(url: string) {
    removed.add(url)
    opts.set(opts.get().filter((u) => u !== url))
  }
  function removePending(i: number) {
    const p = pending[i]
    if (p?.preview) URL.revokeObjectURL(p.preview)
    pending.splice(i, 1)
  }

  async function uploadAll(headers?: any) {
    for (const p of pending) {
      const fd = new FormData()
      fd.append('file', p.file)
      const q = new URLSearchParams({ type: opts.type })
      const extra = opts.query?.()
      if (extra) for (const [k, v] of Object.entries(extra)) q.set(k, v)
      const res: any = await $fetch(`/api/admin/upload?${q.toString()}`, { method: 'POST', body: fd, headers })
      opts.set([...opts.get(), res.url])
    }
    pending.length = 0
  }

  async function flushDeletes(headers?: any) {
    for (const url of removed) await deleteUploadFile(url, headers)
    removed.clear()
  }

  onBeforeUnmount(() => {
    for (const p of pending) if (p.preview) URL.revokeObjectURL(p.preview)
  })

  return { previewItems: () => previewItems.value, add, removeSaved, removePending, uploadAll, flushDeletes }
}

// 富文本保存：删除「旧内容里有、新内容里没有」的内联图 + 本次会话上传但未被新内容引用的图
export async function cleanupRichTextImages(opts: {
  oldHtml: string
  newHtml: string
  sessionUploads: string[]
  headers?: any
}) {
  const oldImgs = collectUploadPaths(opts.oldHtml)
  const newImgs = new Set(collectUploadPaths(opts.newHtml))
  const toDelete = oldImgs.filter((u) => !newImgs.has(u))
  for (const u of opts.sessionUploads) if (!newImgs.has(u)) toDelete.push(u)
  for (const url of toDelete) await deleteUploadFile(url, opts.headers)
}

// 富文本取消：本次会话上传的图均未保存，全部视为孤儿删除
export async function cleanupOrphans(sessionUploads: string[], headers?: any) {
  for (const url of sessionUploads) await deleteUploadFile(url, headers)
}
