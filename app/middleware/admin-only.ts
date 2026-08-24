// 后台路由守卫
// 原逻辑：生产态访问 /admin 直接 404（配合 prerender.ignore 让后台不进静态产物）。
// 现状：后台改由 node 后端（NITRO_PRESET=node-server 构建）独立托管；
//       SSG 静态产物仍通过 prerender.ignore 排除 /admin；
//       纯静态 nginx 部署因无 /admin 文件而自然 404，无需此守卫拦截。
// 此处保留为空守卫，仅为了不改动各 admin 页面的 definePageMeta 引用。
export default defineNuxtRouteMiddleware(() => {})
