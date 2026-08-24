# 长期记忆 (MEMORY.md)

## 项目：jxl-yunyoufz02 纺织商贸官网 (Nuxt3 SSG)
- 性质：绍兴柯桥运优纺织有限公司 企业官网。**双形态部署**：官网 SSG 纯静态上 nginx（零运行时）+ 管理后端(node-server 预设 Node 服务)跑 /api 与 /admin。开发态 `pnpm dev` 是统一动态服务器（像 node 后端，不像 nginx），nginx/后端之分只在构建部署时体现
- 固定技术栈：Nuxt 4.5.2 (srcDir=`app`、SSG/nitro static preset=static)、Nuxt UI v4.10、Tailwind v4(@tailwindcss/vite+CSS `@theme`)、WangEditor、SQLite、public/uploads、旧版素材 D:\ideaWorkSpace\jxl-yunyoufz02
- **已弃用 @nuxt/content**：升 Nuxt4 后其强制 better-sqlite3（本机 node v24 无 Python 编译失败），故移除；首页改为 $fetch('/api/products') 取数。**content/ 冗余落盘机制已于 2026-08-21 彻底移除**——删除 content/ 目录、删除 server/utils/content.ts 及其全部调用（post/put/delete/seed），富文本仅存 products.content_md
- **SQLite 用 sql.js(WASM) 不用 better-sqlite3**：本机(node v24)无可用 Python 编译失败，且 sql.js 需 load→内存改→export 写回 .data/site.sqlite（server/db/sqlite.ts，懒加载 getDb()）
- 内容链路：结构化字段→SQLite；富文本 HTML→Markdown 仅存 products.content_md 字段（frontmatter 含 title/category/slug/priceRange/images/status/sort，由 server/utils/md.ts 的 buildProductMarkdown 组装）；不再落 content/ 目录，generate 不经 Nuxt Content
- devServer 固定端口 3000（nuxt.config devServer.port=3000）；AI 不得后台启动 dev，须由用户在 VS Code 终端手动 `pnpm dev`
- 后台 /admin 改由 **node 后端托管**（node-server 预设）：admin-only.ts 已改为空守卫（不再生产态 404）；nuxt.config prerender.ignore '/admin' 仍生效使 SSG 静态产物不含 /admin；纯 nginx 静态部署因无 /admin 文件自然 404
- 构建触发：/api/admin/build 已**移除 dev-only 限制**（node 后端生产态也可调用），跑 `pnpm generate` → .output/public；若设 `process.env.DEPLOY_PATH` 则 `fs.cpSync` 复制到该 nginx 静态根即时生效（返回 `deployed` 字段），未设则 skip 提示。运维脚本 `build:server`/`start:server` 见 package.json；nginx 反代 /api 见 deploy/nginx.conf.example
- 种子数据：npx tsx server/scripts/seed.ts（dev 启动插件自动跑）；分类/轮播/企业信息/示例产品
- 视觉：深色科技感(Dark Tech) 玻璃拟态+渐变光效+网格背景（tailwind.config.ts 主题色 #1FB6FF/#2563EB/#00E0C6）
- 验证：npm run generate 成功产出纯静态，零运行时
- 包管理：用户偏好 **pnpm**（非 npm）启动/安装本项目；dev=`pnpm dev`、构建=`pnpm generate`
- sql.js 的 wasm locateFile 当前硬编码 node_modules/sql.js/dist，pnpm 默认 symlink 下可透明解析（通常可用）；若报 Cannot locate sql-wasm.wasm，改用 createRequire(import.meta.url).resolve('sql.js/package.json') 取真实目录
- 关联坑：已修复——`/api/admin/build` child_process 改为硬编码 `pnpm generate`（用户选此方案，匹配 pnpm 环境）
- 已知坑：Tailwind 无样式——Nuxt3 用 Tailwind 必须显式装并注册 `@nuxtjs/tailwindcss` 模块（modules 数组加它，配置键 tailwindcss.cssPath/configPath 才生效）。本项目曾漏装该模块，导致 @tailwind 指令与 @apply 全无效、页面完全无布局样式。已补装 @6.14.0 并注册。模块是构建期注册，改完必须重启 dev server（非热重载）。
- 已知坑：【Nuxt4 srcDir=app 别名陷阱】`~`/`@` 指向 srcDir(=app/)，`~~`/`@@` 才指向项目根。server/ 仍在项目根（Nuxt4 官方布局），所以 server 文件里 import 根 server 模块必须用 `~~/server/db/sqlite`、`~~/server/utils/...`，误用 `~/server/...` 会被解析成 app/server/... 导致 ENOENT。2026-08-21 已把 15 个 api 文件的 `~/server/` 全局改为 `~~/server/`。
- **分类为单级扁平**（2026-08-21 改）：`/api/categories` 与 `/api/admin/categories` 均直接 `SELECT * FROM categories ORDER BY sort,id` 返回全量扁平数组，**不再返回父子树**。根因：旧接口按 `parent_id IS NULL/NOT NULL` 拆树，而库里顶级分类 `parent_id` 混用 `0` 与 `NULL`，导致 `parent_id=0` 的顶级沦为孤儿被丢弃、下拉几乎空。新增分类 `parent_id` 默认 0（仍属顶级）。分类管理页用表格+查询区(名称+分类下拉筛选)+UModal 新增/编辑（补 `PUT /api/admin/categories`）。公开 `CategoryFilter` 与产品中心过滤已改为扁平渲染，不再读 `.children`。
- **2026-08-24 内容后台化（用户要求“内容不要写死前端，统一后端可维护”）**：AboutPage 的`发展历程 milestones`（4 条年份+描述）前段写死 → 搬到 `company_info.milestones`（JSON `[{year,text}]`）。
  - 链路：`sqlite.ts` ALTER 加列 + 存量库兜底补默认值 → 公有 `company.get.ts` 解析返回 → `useCompany()` 读取 → AboutPage 的 `timelineItems` 用 `company.milestones` → 后台 `admin/company.vue` 加「发展历程」编辑区（增删/最多8条）+ `admin/company.post.ts` 序列化入库；seed 加 `DEFAULT_MILESTONES`。
  - 对照盘点：首页`DEFAULT_STATS`回退是前端兜底（stats 早已后台可配）；首页“核心优势”`t.home.advantages` 在 i18n.ts 字典属**双语界面文案**（非内容数据），保留前端；缺图兜底 `FALLBACK_IMG` 属前端 fallback 逻辑非业务内容。
- **Nuxt UI v4 组件 API 陷阱**：`USelect`（`node_modules/@nuxt/ui/dist/runtime/components/Select.vue` 已核实）用 `:items` 传选项数组，**不是** v3 的 `:options`；若误用 `:options` 会被当普通 attribute 丢弃导致下拉空白。选项对象默认键 `labelKey='label'`、`valueKey='value'`，即 `{ label, value }` 形状直接可用。`UModal` 用 `v-model:open` + `#content` 插槽。

## 中英双语与内容模块（2026-08-21 落地）
- **i18n 为轻量自研**（未装 @nuxtjs/i18n）：`app/utils/i18n.ts` 字典 + `useSiteI18n()`（locale 由路由 /en 前缀推导）；页面实现全在 `app/components/pages/*.vue`，zh 页与 `app/pages/en/**` 均为瘦包装；**必须保留 nuxt.config 的 `components:[{path:'~/components',pathPrefix:false}]`**，否则 pages/ 子目录组件引用不到。内容数据保持中文单语（用户拍板仅界面文案双语）。
- **siteUrl 占位**：nuxt.config `runtimeConfig.public.siteUrl = 'https://www.yunyou-textile.com'`，部署前必须改成真实域名（影响 canonical/OG/sitemap/JSON-LD）。
- 内容模块：news 表（资讯，content_md 存 markdown，详情 marked 渲染）、site_assets 表（type=qualification|partner，About 页资质区/首页 logo 墙）、company_info.stats JSON（首页统计数字，后台企业信息页编辑，空回退默认）。后台菜单：产品/分类/新闻/资质与伙伴/轮播/企业信息/构建。
- 询盘入口：/contact 页「填写需求」外链腾讯文档 docs.qq.com/form/page/DQVJJSnJEVGttT2dN + 微信二维码（public/uploads/contact/wechat-qr.png），**无自建表单**（用户拍板）。
- SEO：usePageSeo()（OG/hreflang/JSON-LD）+ server/routes/sitemap.xml.ts、robots.txt.ts（prerender 落静态）+ nitro:init 钩子从 DB 注入详情页路由。
- 构建坑：VS Code 腾讯云 copilot 扩展 safe-delete 拦截 @nuxt/cli 清理 .cache（>500 文件）导致 generate 失败，先手动 rd node_modules\.cache\nuxt 再跑；generate 与用户 dev server 并发共用 .nuxt 会导致日志统计异常（产物正常）。

## 用户规则（强约束）
- 遇需决策/不确定逻辑意图必须停下提问，不要猜测（已多次执行：内容链路/图片/构建/SQLite驱动均经用户拍板）

## 2026-08-24 全站审视 P0+P1+P2 落地（用户拍板全做）
- **后台登录鉴权**：密码 env `ADMIN_PASSWORD`（默认 `yunyou-admin` 启动时告警），HMAC 签名 `exp.sig` HttpOnly Cookie 7天；`server/utils/auth.ts` + `server/middleware/admin-auth.ts`（拦截 /api/admin/**，放行 login/logout/me）+ login/logout/me 接口 + `app/pages/admin/login.vue`（layout:false）+ `app/middleware/admin-auth.global.ts`（SSR 透传 Cookie 校验 /admin/**，未登录跳 /admin/login）。**勿用布局 onMounted 守卫**——后台页 SSR 阶段就发 admin API 请求会先 401 报错。
- **upload.post.ts** 加 MIME 白名单校验（jpg/png/webp/gif ≤5MB，拒绝即删临时文件）。
- **ICP**：company_info 加 icp 列（try ALTER 迁移）、CompanyInfo 类型、后台企业信息表单字段、SiteFooter 渲染（空不显示）。
- **产品中心**：加关键词搜索框 + UPagination 客户端分页（PAGE_SIZE=12，切换分类/搜索重置页码）。**注意：SSG 静态站无 /api 运行时，交互过滤必须客户端实现**——旧记忆"改 ?categoryId= 服务端传参"对列表页不适用（详情相关推荐构建期可用）。
- **sanitize**：pnpm add sanitize-html(+@types)；`server/utils/sanitize.ts` cleanRichText 白名单清洗，应用于 products/[slug] 与 news/[slug] 的 marked 输出（v-html 源头）。
- **P2**：BackTop.vue 组件挂 default 布局；sqlite.ts wrapper 加 transaction() 批量只落盘一次；移除未用依赖 uuid；README 全面重写至 Nuxt4 现架构（含部署 checklist）。company useAsyncData key 已统一 'company'、类型已在 app/types（无需再做）。
- 待用户提供：ICP 备案号、真实域名（siteUrl 占位 https://www.yunyou-textile.com）、生产 ADMIN_PASSWORD。

## 2026-08-24 后续修复（图标误报 / 首页精选 / 后台布局与分页）
- **[Icon] failed to load 真根因**：不在 client bundle 的动态图标由 @iconify/vue 直连 api.iconify.design（网络不通→warn，SSR 已渲染故显示正常）。修复：nuxt.config `icon.clientBundle.icons` 显式列出 7 个（newspaper/phone/mail/message-circle/map-pin/file-text/info）；serverBundle.collections:['lucide'] 也已加。**教训：终端告警先查消息来源源码再下结论。**
- **NUXT_E3004 company**：同 key 不同内联 handler；新建 app/composables/useCompany.ts 统一。
- **首页产品精选为空 bug**：HomePage 过滤 p.status===1 但公开 API 映射不含 status → 全被滤掉。已修：API 返回 status/featured/sort。
- **产品 featured 首页展示标识**：products 表加 featured 列（try ALTER 迁移）、后台表单复选框+列表星标列、HomePage 优先展示 featured≤8 个、全未勾选回退前 8 个。
- **后台列表分页**：app/composables/useAdminPaged.ts（客户端切片，pageSize=15，total 收敛页码）；products/categories/news 三页接入 UPagination + 共 N 条文案。**坑：分页块必须放在 v-if 列表容器内部**，放外面会切断 v-else 表单配对 → "v-else has no adjacent v-if" 编译错。
- **后台 SSR 数据为空大坑**：鉴权后页面内 useAsyncData 的 $fetch('/api/admin/*') 在 SSR 时**不会自动透传 Cookie** → 被中间件 401 → useAsyncData error 不抛出、data=null → 列表静默空白（客户端手动 fetch 却正常）。修复：所有 admin 页面统一 `const apiHeaders = import.meta.server ? useRequestHeaders(['cookie']) : undefined` 并传给每个 $fetch（含 index.vue 仪表盘 Promise.all）。
- products.put.ts 已支持部分字段更新（name 兜底 existing.name），但 dev nitro 对该文件热重载疑似失效——部分更新场景仍可能 500，重启后生效；后台表单全量提交不受影响。
- **2026-08-24 后台筛选补全**：products.vue 查询区（名称/Slug、分类下拉、状态、首页展示 + 重置）；news.vue 查询区（标题、状态 + 重置）；两页 filtered → useAdminPaged(filtered) 且 watch(filtered) 重置页码；空态文案"暂无符合条件的…"。categories.vue 早已具备（名称+下拉+分页）勿重复加。
- **2026-08-24 分页常显 + pageSize=10**：UPagination 去掉 totalPages>1 隐藏条件（用户要求一直显示）+ :sibling-count="1"；useAdminPaged 默认 pageSize 15→10。
- **2026-08-24 删除二次确认**：最终方案为 **Popover 内联确认**（用户否决 Modal 方案）：app/components/ConfirmDelete.vue 包裹触发按钮，UPopover 气泡含警示文案+取消/删除，confirm 事件后才执行 remove()；5 个后台页接入（products/categories/news 带具体名称，banners/assets 通用文案）。useConfirm/ConfirmDialog 弹窗方案已废弃并删除文件。categories.delete 服务端对含产品的分类返回 409 已实测生效。
- **2026-08-24 轮播链接修复**：HeroBanner 主 CTA 原写死 /products 忽略 banner.link。改为 computed activeLink（当前 banner link 非空用之，空回退 localePath('/products')）；外链(http/https)自动 target=_blank+rel=noopener；CTA 文案动态：有自定义 link→`common.viewDetail`（查看详情），无→browseProducts；:key="activeLink" 切换重渲染。已实测内链/外链两种场景。
- **2026-08-24 全站组件化（用户拍板「全站彻底组件化」，尽量用 Nuxt UI 现成组件、不重复造轮子）**：
  - `HeroBanner`：轮播引擎改 **UCarousel**（`fade`+`loop`+`autoplay`+触摸滑动），删除手写 setInterval/渐隐/触滑逻辑；通过 `@select` 上报 active 供文案层/CTA；悬停暂停经 section `@mouseenter/@mouseleave` 调 `emblaApi.plugins().autoplay.stop()/play()`（见 carouselApi() helper 兼容 expose 的 ref 或 unwrap）；箭头改 **UButton**。**注意：UCarousel 通过 defineExpose 暴露 emblaApi，父组件用 template ref 取 `.emblaApi`（可能是 ref 或已 unwrap，统一 `e.value ?? e` 兜底）**。
  - `ProductDetail`/`NewsDetail`：手写「首页 / 产品 / 当前」面包屑 → **UBreadcrumb**（`items` 用 `{to,label}`，末项无 to 即当前页）。
  - `ProductCard`：整卡改 **UCard**（`:as="NuxtLink"` 转发 `to`）+ 分类 tag 改 **UBadge**；首页/产品列表/相关推荐均复用。
  - `ProductDetail` 多图画廊：主图改 **UCarousel**（items=images，缩略图点击经 `galleryRef.emblaApi.scrollTo(i)`）；分类 pill 改 **UBadge**。
- **2026-08-24 组件瘦身（用户要求「只有需复用的才封装，不散」）**：`HeroBanner.vue` 仅首页使用，**已内联进 `components/pages/HomePage.vue` 并删除独立文件**（逻辑用 hero* 前缀命名，template 直接内嵌，样式 banner-fade 移入 HomePage scoped style）。保留的组件均为真复用：ProductCard(3处)/BaiduMap(2处)/ConfirmDelete(后台5页)/RichEditor(后台2页)/SiteNav+SiteFooter+BackTop(布局层)。`components/pages/*Page.vue` 不是"单挂"——是中英文 `/` 与 `/en/**` 瘦包装共用的实现，必须保留。
  - `AboutPage` 发展历程：手写绝对定位时间线 → **UTimeline**（`#wrapper` 插槽渲染 glass 卡片；items={title,description,icon}）。
  - `ProductsPage` 分类筛选：手写侧边按钮/横向 chips → **UTabs**（桌面 `orientation=vertical`、移动横向，两个实例 `v-model` 同一 `selected`，`selected` 改为 number，0=全部；`:content="false"` 关闭面板只留列表；计数走 item.badge）。
  - 布局要点：UCarousel 要自己给 viewport/container/item 加 `h-full`/`basis-full` 才能撑满 hero/画廊；UTabs pill 样式用 `:ui` 覆盖 indicator/trigger 到品牌蓝。
  - **未验证视觉**：这批改动未起 dev server 肉眼确认，需 `pnpm dev` 后逐页核对（轮播 fade 铺满/画廊高度/时间线/筛选 tabs 高亮）。
