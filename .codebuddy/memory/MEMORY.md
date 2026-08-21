# 长期记忆 (MEMORY.md)

## 项目：jxl-yunyoufz02 纺织商贸官网 (Nuxt3 SSG)
- 性质：绍兴柯桥运优纺织有限公司 企业官网，开发态内容中台 + 生产态纯静态
- 固定技术栈：Nuxt 4.5.2 (srcDir=`app`、SSG/nitro static preset=static)、Nuxt UI v4.10、Tailwind v4(@tailwindcss/vite+CSS `@theme`)、WangEditor、SQLite、public/uploads、旧版素材 D:\ideaWorkSpace\jxl-yunyoufz02
- **已弃用 @nuxt/content**：升 Nuxt4 后其强制 better-sqlite3（本机 node v24 无 Python 编译失败），故移除；首页改为 $fetch('/api/products') 取数，content/products/*.md 仅作冗余落盘（不再被读取）
- **SQLite 用 sql.js(WASM) 不用 better-sqlite3**：本机(node v24)无可用 Python 编译失败，且 sql.js 需 load→内存改→export 写回 .data/site.sqlite（server/db/sqlite.ts，懒加载 getDb()）
- 内容链路：结构化字段→SQLite；富文本 HTML→Markdown 落 content/products/*.md（frontmatter 含 title/category/slug/priceRange/images/status/sort）；generate 时不再经 Nuxt Content
- devServer 固定端口 3000（nuxt.config devServer.port=3000）；AI 不得后台启动 dev，须由用户在 VS Code 终端手动 `pnpm dev`
- 后台 /admin 仅 dev：middleware/admin-only.ts + nuxt.config prerender.ignore '/admin'；生产构建不进产物
- 构建触发：/api/admin/build (dev only) child_process 跑 npm run generate → .output/public，运维手动部署
- 种子数据：npx tsx server/scripts/seed.ts（dev 启动插件自动跑）；分类/轮播/企业信息/示例产品
- 视觉：深色科技感(Dark Tech) 玻璃拟态+渐变光效+网格背景（tailwind.config.ts 主题色 #1FB6FF/#2563EB/#00E0C6）
- 验证：npm run generate 成功产出纯静态，零运行时
- 包管理：用户偏好 **pnpm**（非 npm）启动/安装本项目；dev=`pnpm dev`、构建=`pnpm generate`
- sql.js 的 wasm locateFile 当前硬编码 node_modules/sql.js/dist，pnpm 默认 symlink 下可透明解析（通常可用）；若报 Cannot locate sql-wasm.wasm，改用 createRequire(import.meta.url).resolve('sql.js/package.json') 取真实目录
- 关联坑：已修复——`/api/admin/build` child_process 改为硬编码 `pnpm generate`（用户选此方案，匹配 pnpm 环境）
- 已知坑：Tailwind 无样式——Nuxt3 用 Tailwind 必须显式装并注册 `@nuxtjs/tailwindcss` 模块（modules 数组加它，配置键 tailwindcss.cssPath/configPath 才生效）。本项目曾漏装该模块，导致 @tailwind 指令与 @apply 全无效、页面完全无布局样式。已补装 @6.14.0 并注册。模块是构建期注册，改完必须重启 dev server（非热重载）。
- 已知坑：【Nuxt4 srcDir=app 别名陷阱】`~`/`@` 指向 srcDir(=app/)，`~~`/`@@` 才指向项目根。server/ 仍在项目根（Nuxt4 官方布局），所以 server 文件里 import 根 server 模块必须用 `~~/server/db/sqlite`、`~~/server/utils/...`，误用 `~/server/...` 会被解析成 app/server/... 导致 ENOENT。2026-08-21 已把 15 个 api 文件的 `~/server/` 全局改为 `~~/server/`。
- **分类为单级扁平**（2026-08-21 改）：`/api/categories` 与 `/api/admin/categories` 均直接 `SELECT * FROM categories ORDER BY sort,id` 返回全量扁平数组，**不再返回父子树**。根因：旧接口按 `parent_id IS NULL/NOT NULL` 拆树，而库里顶级分类 `parent_id` 混用 `0` 与 `NULL`，导致 `parent_id=0` 的顶级沦为孤儿被丢弃、下拉几乎空。新增分类 `parent_id` 默认 0（仍属顶级）。分类管理页用表格+查询区(名称+分类下拉筛选)+UModal 新增/编辑（补 `PUT /api/admin/categories`）。公开 `CategoryFilter` 与产品中心过滤已改为扁平渲染，不再读 `.children`。
- **Nuxt UI v4 组件 API 陷阱**：`USelect`（`node_modules/@nuxt/ui/dist/runtime/components/Select.vue` 已核实）用 `:items` 传选项数组，**不是** v3 的 `:options`；若误用 `:options` 会被当普通 attribute 丢弃导致下拉空白。选项对象默认键 `labelKey='label'`、`valueKey='value'`，即 `{ label, value }` 形状直接可用。`UModal` 用 `v-model:open` + `#content` 插槽。

## 用户规则（强约束）
- 遇需决策/不确定逻辑意图必须停下提问，不要猜测（已多次执行：内容链路/图片/构建/SQLite驱动均经用户拍板）
