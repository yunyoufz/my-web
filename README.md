# 绍兴柯桥运优纺织有限公司 · 企业官网

纺织商贸企业官网（中英双语），采用 **Nuxt 4 双形态部署架构**：

- **官网 SSG**：`pnpm generate` 产出纯静态文件（`.output/public`），由 nginx 托管，**零运行时**；
- **管理后端**：`pnpm build:server` 产出 Node 服务（node-server 预设），运行 `/api` 与后台 `/admin`，供后台编辑与「一键构建」部署使用（构建后自动复制到 `DEPLOY_PATH` 指向的 nginx 静态根）。

---

## 技术栈

| 能力     | 选型                                                                                  |
| -------- | ------------------------------------------------------------------------------------- |
| 框架     | Nuxt 4.5（srcDir=`app/`；SSG `nitro static` + 后端 `node-server`）              |
| UI/样式  | Nuxt UI v4 + Tailwind CSS v4（深色科技感主题）                                        |
| 富文本   | WangEditor（后台编辑）；前台正文 marked 渲染 + sanitize-html 清洗                     |
| 数据库   | **sql.js（WASM，零原生编译）**，落盘 `.data/site.sqlite`                      |
| 图片上传 | formidable →`public/uploads/`（仅允许 jpg/png/webp/gif，≤5MB）                    |
| i18n     | 自研轻量双语（`app/utils/i18n.ts` + `/en/` 路由前缀，界面文案双语，内容中文单语） |

> 为什么用 sql.js 而非 better-sqlite3：本机 Node v24 无 Python 编译环境，better-sqlite3 无法编译。

---

## 目录结构（核心）

```
├─ nuxt.config.ts               # SSG 配置 / prerender / siteUrl
├─ app/
│  ├─ layouts/{default,admin}.vue
│  ├─ middleware/admin-auth.global.ts   # 后台登录守卫（SSR 透传 Cookie 校验）
│  ├─ pages/                    # zh 页面 + en/** 英文页（瘦包装复用组件）
│  │  └─ admin/                 # 后台：仪表盘/产品/分类/新闻/资质伙伴/轮播/企业信息/构建/登录
│  ├─ components/pages/*.vue    # HomePage/ProductsPage/... 中英共用页面实现
│  ├─ components/               # SiteNav/SiteFooter/ProductCard/BackTop/ConfirmDelete/BaiduMap/RichEditor...（轮播已内联进 HomePage）
│  ├─ composables/useSiteI18n.ts、usePageSeo.ts
│  ├─ utils/i18n.ts             # zh/en 字典
│  └─ types/index.ts            # Product/Category/NewsItem/CompanyInfo 等类型
├─ server/
│  ├─ middleware/admin-auth.ts  # Nitro 全局中间件：拦截 /api/admin/**（除登录登出）
│  ├─ utils/{auth,sanitize,md}.ts  # HMAC 签名 Cookie 鉴权 / 富文本白名单清洗 / HTML→MD
│  ├─ db/sqlite.ts              # sql.js 封装（懒加载 getDb、transaction 批量落盘）
│  ├─ api/                      # 公开接口 + admin/* 管理接口（login/logout/me 受保护）
│  ├─ routes/sitemap.xml.ts、robots.txt.ts
└─ public/uploads/              # 上传图片，随产物部署
```

---

## 安全与后台登录

- 后台密码由环境变量 **`ADMIN_PASSWORD`** 配置；未设置时使用默认值 `yunyou-admin` 并在启动日志告警（生产务必设置）。
- 登录后签发 HMAC 签名的 HttpOnly Cookie（7 天有效），Nitro 中间件统一拦截 `/api/admin/**`。
- 上传接口仅接受 jpg/png/webp/gif，单文件 ≤5MB。
- 可选 `ADMIN_SECRET` 覆盖签名密钥。

## 常用命令（pnpm）

```bash
pnpm install
pnpm dev            # http://localhost:3000 ，加载 .env.development ，后台 /admin（需登录）
pnpm generate       # 官网纯静态产物 → .output/public（加载 .env.production）
pnpm build:server   # 构建 node 后端（NITRO_PRESET=node-server，加载 .env.production）
pnpm start:server   # 启动后端（--env-file=.env.production 注入生产环境变量，构建按钮会复制产物到 DEPLOY_PATH）
```

## 环境变量（.env.* 配置）

所有按环境区分的配置统一放在 env 文件，**切勿提交到仓库**（`.env.example` 为模板）：

| 文件 | 用途 | 加载方式 |
| --- | --- | --- |
| `.env.development` | 本地开发 | `pnpm dev` 自动 `--dotenv .env.development` |
| `.env.production`  | 生产部署 | `generate`/`build:server` 用 `--dotenv`；`start:server` 用 `node --env-file` 注入 |

变量清单（详见 `.env.example`）：

- `NODE_ENV`：`development` / `production`，生产态使后台登录 Cookie 带 `secure`（需 HTTPS）。
- `ADMIN_PASSWORD` / `ADMIN_SECRET`：后台登录密码与 Cookie 签名密钥（生产务必改强随机值）。
- `COOKIE_SECURE`：后台登录 Cookie 是否带 `secure`（仅 HTTPS 才发送）。`true`=仅 HTTPS 可登录（生产推荐，需 TLS 终止）；`false`=允许 HTTP 登录（仅限内网/可信网络，明文有截获风险）。不设置时默认：`NODE_ENV=production`→`true`，否则 `false`。
- `DEPLOY_PATH`：build 接口生成 SSG 后复制到的 nginx 静态根（与 `deploy/nginx.conf.example` 的 `root` 一致；为空则只生成不部署）。
- `NUXT_PUBLIC_SITE_URL`：站点域名，覆盖 `runtimeConfig.public.siteUrl`（影响 canonical/OG/sitemap/JSON-LD）。
- `NUXT_PUBLIC_BAIDU_MAP_AK`：百度地图 Key，覆盖 `runtimeConfig.public.baiduMapAk`。

> 生产说明：Nuxt 在构建产物运行后**不会自动读取 `.env`**，故 `start:server` 用 `node --env-file=.env.production`（Node ≥ 20.6 原生支持）注入；若用 systemd 托管，可在 unit 中 `EnvironmentFile=/path/.env.production` 代替。

## 部署 checklist

1. 复制 `.env.example` 为 `.env.production`，设置 `NUXT_PUBLIC_SITE_URL` 真实域名（影响 canonical/OG/sitemap/JSON-LD）。
2. 设置 `ADMIN_PASSWORD`（与可选 `ADMIN_SECRET`）为强随机值。
3. 设置 `DEPLOY_PATH` 指向 nginx 静态根（与 `deploy/nginx.conf.example` 的 `root` 一致）。
4. 企业信息后台填写 ICP 备案号（页脚自动展示，留空不显示）。
5. nginx 托管 `.output/public`，反代 `/api` 到 node 后端（见 `deploy/nginx.conf.example`）。

## 视觉主题

深色科技感（Dark Tech）：玻璃拟态卡片 + 渐变光晕 + 网格背景。主题色见 CSS `@theme`：
`primary.cyan #1FB6FF` / `primary.blue #2563EB` / `ink.900 #0A0E1A` 等。

## 已知坑

1. sql.js WASM 路径硬编码 `node_modules/sql.js/dist`；若报 `Cannot locate sql-wasm.wasm`，改用 `createRequire(import.meta.url).resolve('sql.js/package.json')` 解析真实目录。
2. Tailwind/Nuxt UI 配置为构建期注册，改动后必须重启 dev server。
3. Nuxt4 别名：`~`=app/、`~~`=项目根；server/ 内互引必须用 `~~/server/...`。
4. VS Code 腾讯云 copilot 扩展 safe-delete 可能拦截 generate 的 .cache 清理，先手动删 `node_modules\.cache\nuxt`。
5. 产品中心分类筛选/搜索/分页均为客户端实现——SSG 静态部署下无 `/api` 运行时。
