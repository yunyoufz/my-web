// 第三方类型补丁（仅消除 TS 报错，不影响运行/Vite 打包）

// 1. CSS 副作用导入（@wangeditor/editor 等直接 import '.css'）
declare module '*.css' {
  const css: string
  export default css
}

// 2. @wangeditor/editor-for-vue@5.1.12 的 package.json exports 缺 types 条件，
//    在 Bundler 解析下读不到自带 .d.ts，这里直接声明用到的两个组件。
declare module '@wangeditor/editor-for-vue' {
  import type { DefineComponent } from 'vue'
  export const Editor: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
  export const Toolbar: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
}
