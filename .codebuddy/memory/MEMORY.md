# 长期记忆 (MEMORY.md)

## 项目：jxl-yunyoufz02 运优纺织企业官网
- 绍兴柯桥运优纺织有限公司企业官网。双形态部署：官网 SSG 纯静态上 nginx（零运行时）+ 管理后端（node-server 预设 Node 服务）跑 `/api` 与 `/admin`。开发态 `pnpm dev` 是统一动态服务器；nginx/后端之分只在构建部署时体现。
- 固定技术栈：Nuxt 4.5.2（srcDir=`app`、nitro preset=`static`）、Nuxt UI v4.10、Tailwind v4（`@tailwindcss/vite` + CSS `@theme`）、WangEditor、SQLite、sql.js WASM、public/uploads。
- 包管理：用户偏好 **pnpm**，dev=`pnpm dev`，构建=`pnpm generate`。

## 环境变量配置（2026-08-27 锁定）
- 新增 `.env.example`（提交模板）、`.env.development`、`.env.production`（均 gitignore，含密钥不提交）。`.gitignore` 已加 `.env`/`.env.*` 但 `!.env.example`。
- 加载方式（package.json scripts）：`dev`→`nuxt dev --dotenv .env.development`；`generate`/`build:server`→`--dotenv .env.production`；`start:server`→`node --env-file=.env.production .output/server/index.mjs`（Node ≥20.6 原生 `--env-file`）。
- **关键约束（Nuxt 官方）**：构建产物运行后**不会自动读 `.env`**，故生产 node-server 必须靠 `--env-file`/systemd `EnvironmentFile=` 注入；`runtimeConfig` 生产态只自动捕获 `NUXT_` 前缀变量。
- 变量清单：①`NODE_ENV`(dev/prod)；②`ADMIN_PASSWORD`/`ADMIN_SECRET`(后台密码/HMAC 密钥)；③`DEPLOY_PATH`(build 接口复制 SSG 到的 nginx 静态根，空则不部署)；④`NUXT_PUBLIC_SITE_URL`(覆盖 runtimeConfig.public.siteUrl)；⑤`NUXT_PUBLIC_BAIDU_MAP_AK`(覆盖 runtimeConfig.public.baiduMapAk)；⑥`COOKIE_SECURE`(后台登录 Cookie 是否 secure，默认 prod→true 否则 false，设 false 允许 HTTP 登录)。
- **HTTP 登录（2026-08-27）**：`login.post.ts` 的 cookie `secure` 由 `COOKIE_SECURE` 环境变量控制（缺省按 NODE_ENV 推断）。用户需 HTTP 登录→`.env.production` 已设 `COOKIE_SECURE=false`（内网/可信网络安全提示）；若改 HTTPS 须设回 true。
- 当前 `.env.development` 与 `.env.production` 内容暂一致（仅 NODE_ENV/DEPLOY_PATH 按环境区分），密钥为占位值待运维替换。

## 关键架构约定
- **已弃用 @nuxt/content**：内容链路走结构化字段→SQLite；富文本**直接存 HTML**（`content/` 已删）。
- **SQLite 用 sql.js (WASM)**：`server/db/sqlite.ts` 懒加载 getDb()，export 写回 `.data/site.sqlite`。sqlite.ts 不含建表/迁移 SQL，表结构由文件本身维护，DB 用户自行备份。
- **内容后台化 + 不写死前端（2026-08-26 锁定）**：SEO description、统计、腾讯表单链接、ogImage、品牌名（中文=company.name；英文=company.nameEn，空回退 name，无写死回退文案）一律读 `company.*`；百度地图 AK 经 `runtimeConfig.public.baiduMapAk`（nuxt.config 留 `''` 占位，真实值由 `.env.*` 的 `NUXT_PUBLIC_BAIDU_MAP_AK` 注入）；i18n 仅界面文案。`usePageSeo` 内部必须 `await useCompany()`。
- **中英双语（仅界面文案）**：自研 `app/utils/i18n.ts` + `/en/` 路由前缀推导 locale；内容中文单语。
- **SSG 约束**：公开列表页过滤/搜索/分页必须客户端实现；服务端过滤仅构建期。
- **后台部署**：`/admin` 由 node-server 托管，`nuxt.config` prerender.ignore `/admin`；`/api/admin/build` 调 `pnpm generate`→`.output/public`，设 `DEPLOY_PATH` 则复制到 nginx 静态根。

## 强约束与用户规则
- 遇需决策/不确定逻辑意图必须停下提问，不猜测（多次执行）。
- **优先用成熟开源组件**（2026-08-25）：能用现成库（如 nuxt-easy-lightbox 灯箱）就不手写；自写前确认无合适组件并让用户拍板。
- AI 不得后台启动 dev，须用户手动 `pnpm dev`，端口固定 3000。
- 遇不确定 API/库函数必须先查 **Context7 MCP** 官方文档，禁止猜测/幻觉 API。
- `ADMIN_PASSWORD` 默认 `yunyou-admin`（启动告警），生产必须替换；鉴权 HMAC 签名 `exp.sig` HttpOnly Cookie 7天。

## 常见陷阱
- **别名**：`~`/`@`=app/；`~~`/`@@`=项目根。server 内互引必须 `~~/server/...`。
- **Tailwind**：必须注册 `@nuxtjs/tailwindcss`，改后重启 dev。
- **Nuxt UI v4**：`USelect` 用 `:items`；`UModal` 用 `v-model:open`+`#content`；`UTable` 自定义列走 `cell`/`#id-cell`。
- **Nuxt UI v4 主题色归 app.config.ts（2026-08-27 确诊）**：`ui.colors`（`primary`/`neutral` 等）是 v4 设计系统语义色，属 `defineAppConfig({ ui: { colors } })`（放 `app/app.config.ts`），**不是** `nuxt.config.ts` 里 `@nuxt/ui` 模块选项的键（`ModuleOptions` 无 `colors`，写进去 TS2353）。`nuxt.config` 的 `ui` 仅放有效键如 `fonts:false`。
- **Nuxt 4 `dir` 不接受 `components`（2026-08-27 确诊）**：`dir` 选项仅支持 `app/assets/layouts/middleware/modules/pages/plugins/shared/public`，写 `dir.components` 会 TS2353。组件目录由顶层 `components` 选项（或默认 `~/components`）配置。
- **页面布局用官方组件不手写（2026-08-26/27 确认）**：标题栏用 `UPageHeader`(`title`+`#links`)，粘性靠 `:ui` 覆盖（`root:'sticky top-0 z-30 bg-default/95 backdrop-blur border-b border-default'`）；底部操作栏 `UCard` `:ui root:'sticky bottom-0 ...'`；不要自写 `sticky`/`flex flex-col`/`-mx-*`。`layouts/admin.vue` 的 `<main>` 用 `px-8`（非 `p-8`），`UPageHeader`/底部 `UCard` 须为页面根直接子节点撑满宽度，`UContainer` 仅包内容区（表单页加 `pb-24`）。
- **图标离线（2026-08-25）**：`nitro.preset='static'` 时 @nuxt/icon 默认走公网，必须 `icon:{provider:'server', serverBundle:{collections:['lucide']}, clientBundle:{scan:true}}` 从本地内联 SVG。
- **后台 SSR Cookie 透传**：admin 页 `$fetch` 需 `import.meta.server ? useRequestHeaders(['cookie']) : undefined`。
- **build:server 脚本** `NITRO_PRESET=node-server` 是 POSIX 语法（生产用 Linux）；dev 用 `pnpm dev` 不受影响。
- **WangEditor 富文本展示样式独立成文件（2026-08-27 确诊）**：官方 `style.css` 仅含编辑器 UI + p/h/blockquote/table/code 结构样式，**不含** ul/ol 的 list-style 与缩进，且其 `.w-e-text-container *{margin:0;padding:0}` 清零列表缩进。列表符号/序号/缩进必须在独立 `app/assets/css/wangeditor-content.css` 自定义（该文件于 `nuxt.config` 中在官方 `style.css` 之后全局引入），否则 SSG 公开页列表不显示。**待办列表需单独处理**：WangEditor 实际渲染的 todo 项是 `<div data-w-e-type="todo"><input type="checkbox" disabled>文字</div>`（**不是** `.w-e-todo` class，也**没有** `display:flex`），因此不能用 `.w-e-todo` 选择器（曾用错导致无效）。`wangeditor-content.css` 须用 `[data-w-e-type="todo"]` 选择器补 `display:flex` + `margin-left:1.75em` 才能与 ul/ol 对齐。勿把富文本展示样式塞进 `main.css`（用户明确要求）；勿误信"列表靠 `[data-slate-editor]` 的 `padding:0 10px`"（那是编辑区左右留白，非 li 悬挂缩进）——此前记忆中该结论有误，已纠正。
- **代码块关键字配色 = 客户端 Prism.js（离线，2026-08-27 落地）**：WangEditor `getHtml()` 只输出纯标签 + `language-xxx` 类，不含 token 颜色 span（编辑器彩色是活视图临时装饰）。展示端用 Prism 重新上色：新增 `app/utils/codeHighlight.ts`，顶部 `import Prism from 'prismjs'` + 静态 `import 'prismjs/components/prism-*'`，导出 `highlightCodeBlocks(root)` 调 `Prism.highlightAllUnder(root)`。NewsDetailPage/ProductDetailPage 在 `onMounted` + `watch(body)` 经动态 `import('~/utils/codeHighlight')` 触发（仅 client 执行，不进 SSR）；容器加 `ref="containerRef"`。prismjs 已装为依赖（1.30.0），由 Vite 打进本站客户端 chunk，**绝不用 CDN/autoloader 在线拉**。配色复用官方 `style.css` 已有的 `.token.*` 规则（`cleanRichText` 保留 class 故 `language-xxx` 不被洗掉）。
- **Prism 组件导入顺序坑（2026-08-27 确诊）**：`prism-php` 依赖 `Prism.languages.markup.tokenizePlaceholders`，该方法是 `prism-markup-templating` 注入的。若 `codeHighlight.ts` 里 `prism-php` 在 `prism-markup-templating` **之前**求值，会抛 `Cannot read properties of undefined (reading 'tokenizePlaceholders')`，导致整个模块加载失败、`await import()` 被拒、mounted hook 报错、Prism 完全不跑（连默认 javascript 都不高亮）。**必须在 `prism-php` 前导入 `prism-markup-templating`，且它在 `prism-markup` 之后**。调试时 `node_modules` 被 .gitignore，`search_content` 对它的结果不可信（假阴性），应直接 `read_file` 或 `execute_command`+`findstr`。

## 重要数据约定
- **分类扁平单级**：`parent_id` 默认 0，`ORDER BY sort,id` 返回扁平数组。
- **产品/新闻表**：`content_html`（存 WangEditor 原始 HTML，保存经 `cleanRichText` 清洗；无 `content` 列、不转 MD）；公开 API 返回 `status/featured/sort`。
- **富文本清洗（2026-08-25 锁定）**：自写 `cleanRichText`（`server/utils/sanitize.ts`）——正则移除执行型标签(script/style/iframe/object/embed/link/meta/base/form/frameset/frame/noscript/button/textarea/select/option)、剥离 `on*` 事件属性、`href="javascript:"`、`style` 内禁 `expression()/url()/javascript:/@import`；其余原样保留。公开页 `<div class="w-e-text-container"><div data-slate-editor v-html=...>` 渲染，深色适配与列表结构样式由独立 `app/assets/css/wangeditor-content.css` 承载（`nuxt.config` 在官方 `style.css` 之后全局引入）。清洗是入库时执行，旧库 HTML 需重存才写回。
- **企业信息 company_info**：含 stats/milestones/icp + 后台化字段 logo/about_image/wechat_qr/doc_form_url/hero_*/advantages/seo_*/name_en/city。新增列迁移放 `server/utils/companySchema.ts` 的 `ensureCompanyColumns()`（PRAGMA+幂等 ALTER），`normalizeCompany()` 映射 snake→camel。字段当前单语中文。
- **图片无默认回退（2026-08-25）**：about_image/wechat_qr/logo 为空则 v-if 不渲染，不写死占位图。
- **上传「保存时才真正上传」+ 删旧文件（2026-08-26）**：统一 `app/composables/useDeferredUpload.ts`；白名单 jpg/png/webp/gif ≤5MB。

## 图片比例规范与裁剪（2026-08-28 锁定）
- **混合方案（用户拍板）**：cover 类字段在后台**上传时即裁剪锁比例**（vue-advanced-cropper，客户端 canvas）；contain 类字段**仅展示端约束、不裁剪**（Logo/二维码等需完整显示，裁剪会破坏）。
- **导出格式（2026-08-28 改 webp）**：裁剪结果默认 `image/webp`、`quality=0.9`（体积比 jpg 小 25~35%，利于 SSG 加载/SEO；现代浏览器全覆盖，cover 类均不透明）。`CropImageModal`/`CropFileUpload` 的 `outputType` 已参数化可逐字段覆盖。`products.vue` 多图裁剪的 `new File(..., 'image/webp')` 同步改。
- **比例规范**：banner=16:9、产品图集=1:1、新闻封面=16:9、aboutImage=16:9、二维码=1:1（且不可裁切）；logo/合作伙伴/富文本内联图用 `object-contain` 不裁切。
- **新增组件（客户端专用 `.client.vue`，避免 SSR 触 canvas）**：
  - `app/components/admin/CropImageModal.client.vue`：通用裁剪对话框，`<Cropper :stencil-props="{aspectRatio}" :canvas="{maxWidth,maxHeight}">`，确认时 `cropper.getResult().canvas.toBlob(blob=>emit('confirm',blob), outputType, quality)`。API 来自 vue-advanced-cropper 2.8.9 官方文档（Context7 查得）。
  - `app/components/admin/CropFileUpload.client.vue`：单图上传+裁剪包装，`v-model: File|null`，选图→弹 CropImageModal→裁完 Blob 转 File 回传。
- **集成点（cover 类）**：`app/pages/admin/banners.vue`(image)、`company.vue`(aboutImage)、`news.vue`(cover) 把 `UFileUpload` 换成 `CropFileUpload`；`products.vue` 产品图集改成「隐藏 input + 逐张裁剪队列 + 自定义网格预览」，裁完 push 进 `productImages`（对象数组 `{file,url}`）。
- **products.vue 图集真相（重要）**：产品图集**没有**用 `useDeferredImageList`，而是自管 `productImages: ProductImageItem[]` + `savedUrlMap: Map<File,string>` + 自定义 `$fetch` 上传（save 遍历 productImages：已存 URL 保留、新 File 上传、被移除的 flush 删）。原 UFileUpload multiple 自带预览，现替换为自定义网格+裁剪。
- **展示端约束**：`SiteNav` logo 改 `object-contain` + `max-w-[140px]`（横版 logo 不裁切）；`AboutPage` aboutImage 加 `aspect-[16/9] object-cover`；`ProductCard` 列表图 `aspect-[4/3]`→`aspect-square`（统一 1:1，与详情画廊一致）；`wangeditor-content.css` 新增内联 `img{max-width:100%;height:auto;border-radius;margin}`（富文本图不锁比例，仅防溢出）。
- **依赖**：`vue-advanced-cropper@2.8.9`（pnpm 安装）。裁剪为客户端运行时，不影响 SSG。

## 待用户补全
- 真实域名（`runtimeConfig.public.siteUrl` 当前 `https://www.yunyoufz.com`，可由 `.env.production` 的 `NUXT_PUBLIC_SITE_URL` 覆盖，影响 canonical/OG/sitemap/JSON-LD）。
- ICP 备案号；生产 `ADMIN_PASSWORD`/`ADMIN_SECRET`（需改强随机值）。
