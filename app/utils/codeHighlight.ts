// 客户端代码高亮（离线打包，非 CDN）
// 背景：WangEditor 的 getHtml() 只输出纯标签 + `language-xxx` 类，不含逐 token 的颜色 span；
// 编辑器里的彩色高亮是活视图临时装饰，不进导出 HTML。故在展示端用 Prism.js 重新上色
// （官方文档推荐做法：编辑器内部即基于 Prism，展示端自己跑 Prism）。
// 本文件仅在浏览器端通过动态 import() 加载（见详情页 onMounted），绝不在 SSR 执行。

declare module 'prismjs' {
  const Prism: any
  export default Prism
}
declare module 'prismjs/components/*'

import Prism from 'prismjs'
// 基础语言 + 常用语言（注意依赖顺序：clike/markup/javascript 须先于派生语言）
import 'prismjs/components/prism-clike'
import 'prismjs/components/prism-markup'
import 'prismjs/components/prism-css'
import 'prismjs/components/prism-javascript'
import 'prismjs/components/prism-typescript'
import 'prismjs/components/prism-jsx'
import 'prismjs/components/prism-tsx'
import 'prismjs/components/prism-json'
import 'prismjs/components/prism-python'
import 'prismjs/components/prism-java'
import 'prismjs/components/prism-c'
import 'prismjs/components/prism-cpp'
import 'prismjs/components/prism-csharp'
import 'prismjs/components/prism-go'
import 'prismjs/components/prism-rust'
// markup-templating 必须在 php 之前（php 依赖 Prism.languages.markup.tokenizePlaceholders）
import 'prismjs/components/prism-markup-templating'
import 'prismjs/components/prism-php'
import 'prismjs/components/prism-ruby'
import 'prismjs/components/prism-sql'
import 'prismjs/components/prism-bash'
import 'prismjs/components/prism-yaml'
import 'prismjs/components/prism-markdown'

/** 对 root 容器内所有 `<code class="language-xxx">` 重新语法高亮 */
export function highlightCodeBlocks(root: HTMLElement) {
  if (!root) return
  Prism.highlightAllUnder(root)
}
