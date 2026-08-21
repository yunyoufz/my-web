# 绍兴柯桥运优纺织有限公司 · 企业官网

纺织商贸企业官网，采用 **Nuxt 3 静态站点生成（SSG）** 架构：开发态是带本地内容中台（Nitro API + SQLite）的管理后台，生产态只部署 `pnpm generate` 产出的纯静态文件，**零运行时**。

---

## 技术栈

| 能力         | 选型                                                                  |
| ------------ | --------------------------------------------------------------------- |
| 框架         | Nuxt 3（`ssr: true` + `nitro.static` 纯静态）                     |
| 内容管理     | `@nuxt/content`（Markdown 文档）                                    |
| 样式         | Tailwind CSS（深色科技感主题，见`tailwind.config.ts`）              |
| 富文本编辑器 | WangEditor（`@wangeditor/editor` + `@wangeditor/editor-for-vue`） |
| 数据库       | **sql.js（WASM，零原生编译）**，文件落 `.data/site.sqlite`    |
| 图片         | 本地文件系统`public/uploads/`，页面用绝对路径 `/uploads/xxx`      |

> 为什么用 sql.js 而非 better-sqlite3：本机 Node v24 无可用 Python 编译环境，better-sqlite3 预编译二进制缺失，故改用纯 JS 的 WASM 方案。

---

## 目录结构

```
jxl-yunyoufz02/
├─ app.vue                      # 应用入口（NuxtLayout + NuxtPage）
├─ nuxt.config.ts               # SSG / prerender.ignore('/admin') / Content 模块 / head
├─ tailwind.config.ts           # 深色科技感主题（色板、网格背景、辉光、动效）
├─ package.json                 # 依赖与脚本
│
├─ assets/css/
│  ├─ main.css                  # 全局样式（玻璃拟态、网格、section 标题等工具类）
│  └─ tailwind.css              # Tailwind 指令入口
│
├─ components/                  # 公共组件
│  ├─ SiteNav.vue               # 顶部导航（dev 时显示「后台」入口）
│  ├─ SiteFooter.vue            # 页脚
│  ├─ HeroBanner.vue            # 首页轮播
│  ├─ ProductCard.vue           # 产品卡片
│  ├─ CategoryFilter.vue        # 产品中心分类筛选
│  └─ RichEditor.vue            # WangEditor 富文本封装（后台用）
│
├─ layouts/
│  ├─ default.vue               # 前台布局（导航 + 页脚）
│  └─ admin.vue                 # 后台布局（侧边菜单）
│
├─ middleware/
│  └─ admin-only.ts             # 路由守卫：生产态访问 /admin 直接 404
│
├─ pages/
│  ├─ index.vue                 # 首页（轮播 + 简介 + 产品精选 + 优势）
│  ├─ about.vue                 # 关于我们
│  ├─ products/
│  │  ├─ index.vue              # 产品中心（分类筛选 + 列表）
│  │  └─ [slug].vue             # 产品详情（Nuxt Content 渲染 Markdown）
│  └─ admin/                    # 后台管理（仅 dev）
│     ├─ index.vue              # 仪表盘
│     ├─ products.vue           # 产品增删改查
│     ├─ categories.vue         # 分类管理
│     ├─ banners.vue            # 轮播管理
│     ├─ company.vue            # 企业信息编辑
│     └─ build.vue              # 一键构建（触发 pnpm generate）
│
├─ content/
│  └─ products/*.md             # 产品详情（frontmatter + Markdown 正文，Nuxt Content 读取）
│
├─ public/uploads/              # 上传图片（banner / logo / 产品图），随产物部署
│
├─ server/                      # Nitro 服务端（仅 dev 生效）
│  ├─ db/sqlite.ts              # sql.js 封装：懒加载 getDb()、prepare/get/all/run、export 写回
│  ├─ utils/
│  │  ├─ md.ts                  # HTML→Markdown（turndown）+ 组装产品 frontmatter
│  │  └─ content.ts             # 读写 content/products/*.md
│  ├─ scripts/seed.ts           # 种子数据（分类/轮播/企业信息/示例产品），幂等
│  ├─ plugins/seed.ts           # dev 启动自动跑 runSeed()
│  └─ api/
│     ├─ banners.get.ts         # 公开：轮播列表（status=1）
│     ├─ categories.get.ts      # 公开：分类树
│     ├─ company.get.ts         # 公开：企业信息
│     └─ admin/                 # 管理接口（仅 dev 调用）
│        ├─ products.get/post/put/delete.ts
│        ├─ categories.get/post.ts
│        ├─ banners.get/post.ts
│        ├─ company.get/post.ts
│        ├─ upload.post.ts      # 图片上传到 public/uploads
│        └─ build.post.ts       # 触发 pnpm generate（已改为 pnpm）
│
└─ .data/site.sqlite           # 运行时生成的数据库文件（gitignore 友好）
```

---

## 双环境架构（核心）

```
┌───────────────────────── 开发态 (pnpm dev) ─────────────────────────┐
│  浏览器                                                        │
│   ├─ 前台页面 ──$fetch('/api/...')──┐                           │
│   └─ 后台 /admin ──$fetch('/api/admin/...')──► Nitro API       │
│                                              │                 │
│                                              ├─► server/db/sqlite.ts ─► .data/site.sqlite
│                                              ├─► server/utils/content.ts ─► content/products/*.md
│                                              └─► server/api/admin/upload.post ─► public/uploads/*
│  页面同时用 queryContent('products') 读 content/ 目录（Nuxt Content）      │
└────────────────────────────────────────────────────────────────┘

┌───────────────────────── 生产态 (pnpm generate) ──────────────────────┐
│  预渲染：Nuxt 在构建时执行页面 → 调公开 API / 读 content/ → 内联进 HTML  │
│  产物 .output/public：纯静态 HTML + assets + uploads（零运行时）         │
│  /admin 及所有 /api 被排除，不进入产物                                   │
└──────────────────────────────────────────────────────────────────────┘
```

- 前台数据**两条来源**：结构化字段（轮播/分类/企业信息）走公开 API（`/api/...`）；产品详情走 Nuxt Content 读取 `content/products/*.md`。
- 后台写操作在 dev 态触发，把数据写入 SQLite 并同步生成 Markdown 文件；随后点「构建」生成静态站。
- `nuxt.config.ts` 的 `nitro.prerender.ignore: ['/admin', '/admin/**']` 保证后台不进产物；`middleware/admin-only.ts` 保证线上访问 `/admin` 返回 404。

---

## 数据模型（SQLite，四张表）

| 表               | 字段                                                                                               | 说明                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `categories`   | id, parent_id, name, sort                                                                          | 分类树（parent_id 层级）                                   |
| `products`     | id, category_id, name, slug, spec, price_range, images(JSON), content_md, status, sort, created_at | 产品；`content_md` 存 `<frontmatter>\n<markdown 正文>` |
| `banners`      | id, image, title, link, sort, status                                                               | 首页轮播                                                   |
| `company_info` | id, name, intro, contact, address, logo                                                            | 企业信息（单行）                                           |

`products.content_md` 的内容结构（由 `server/utils/md.ts` 的 `buildProductMarkdown` 生成）：

```markdown
---
title: 柔软透气 府绸系列
slug: mianbu-fuchou
category: 棉布系列
categoryId: 1
spec: 幅宽 145cm / 克重 110g
priceRange: 面议
images: ['/uploads/home/mb/fuchou.jpg']
status: 1
sort: 1
nav: false
---
<Markdown 正文（WangEditor HTML 经 turndown 转换）>
```

---

## 常用命令（pnpm）

```bash
# 首次安装（如从 npm 迁移，先清理残留）
rm -rf node_modules package-lock.json
pnpm install

# 启动开发服务器（含后台与 Nitro API）
pnpm dev            # → http://localhost:3000  ，后台 /admin

# 生产构建（纯静态）
pnpm generate       # → .output/public

# 预览构建产物
pnpm preview
```

> 包管理固定用 **pnpm**：后台「构建」按钮 (`server/api/admin/build.post.ts`) 直接执行 `pnpm generate`；本机无 npm。

---

## 种子数据

- 开发态启动时会由 `server/plugins/seed.ts` 自动调用 `runSeed()`（幂等：表非空则跳过）。
- 也可手动执行：`npx tsx server/scripts/seed.ts`
- 种子内容：3 个顶级分类 + 子分类、3 张轮播、企业信息、6 个示例产品（含 Markdown）。

---

## 视觉主题

深色科技感（Dark Tech）：玻璃拟态卡片 + 渐变光晕 + 网格背景。色板在 `tailwind.config.ts`：

- `primary.cyan #1FB6FF` / `primary.blue #2563EB` / `primary.teal #00E0C6`
- 背景 `ink.900 #0A0E1A` 等深色系；`bg-grid-tech` 网格、`shadow-glow` 辉光、`animate-float-slow` / `animate-pulse-glow` 动效。

---

## 注意事项 / 已知坑

1. **sql.js WASM 路径**：`server/db/sqlite.ts` 的 `locateFile` 当前硬编码 `node_modules/sql.js/dist/...`。pnpm 默认把 `sql.js` 做成顶层符号链接，可透明解析；若启动报 `Cannot locate sql-wasm.wasm`，改为用 `createRequire(import.meta.url).resolve('sql.js/package.json')` 解析真实目录。
2. **后台仅 dev**：`/admin`、`/api/admin/*` 不会进入生产产物，线上不可写。
3. **构建触发依赖 pnpm**：`build.post.ts` 已写死 `pnpm generate`，确保环境 PATH 中有 pnpm。
4. **产品分类筛选**：`pages/products/index.vue` 的 `filtered` 当前按 `category` 名匹配（种子与后台均写入分类名）；如需按 `category_id` 精确关联可在此扩展。
