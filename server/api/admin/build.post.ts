import { spawn } from 'node:child_process'
import { cpSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

// POST /api/admin/build
// 1) 运行 pnpm generate 生成 SSG 静态资源（.output/public）
// 2) 若设置了 DEPLOY_PATH 环境变量，则将静态资源复制到该目录（nginx 静态根），实现线上即时生效
// 本接口同时服务于 dev 态与 node 后端生产态（已移除原 dev-only 限制）
export default defineEventHandler(async (event) => {
  const cwd = process.cwd()
  const child = spawn('pnpm', ['generate'], {
    cwd,
    shell: true,
    env: process.env
  })

  let log = ''
  child.stdout?.on('data', (d) => (log += d.toString()))
  child.stderr?.on('data', (d) => (log += d.toString()))

  const done = await new Promise<{ code: number | null; log: string }>((resolve) => {
    const timer = setTimeout(() => {
      child.kill('SIGTERM')
      resolve({ code: -1, log: log + '\n[timeout] build exceeded 5min' })
    }, 5 * 60 * 1000)
    child.on('close', (code) => {
      clearTimeout(timer)
      resolve({ code, log })
    })
  })

  if (done.code !== 0) {
    return { code: done.code, ok: false, deployed: false, log: done.log.slice(-4000) }
  }

  // 复制到 nginx 部署目录（由 DEPLOY_PATH 指定，指向 nginx 静态根）
  const deployPath = process.env.DEPLOY_PATH
  const publicDir = resolve(cwd, '.output/public')
  if (!deployPath) {
    return {
      code: 0,
      ok: false,
      deployed: false,
      log: done.log.slice(-4000) + '\n[skip] 未设置 DEPLOY_PATH，已生成静态资源但未部署。请在 node 后端环境变量中设置 DEPLOY_PATH 指向 nginx 静态根目录。'
    }
  }
  if (!existsSync(publicDir)) {
    return {
      code: 0,
      ok: false,
      deployed: false,
      log: done.log.slice(-4000) + `\n[error] 未找到静态产物目录：${publicDir}`
    }
  }
  try {
    cpSync(publicDir, deployPath, { recursive: true, force: true })
    return {
      code: 0,
      ok: true,
      deployed: true,
      log: done.log.slice(-4000) + `\n[deploy] 已复制静态资源到 ${deployPath}`
    }
  } catch (e) {
    return {
      code: 0,
      ok: false,
      deployed: false,
      log: done.log.slice(-4000) + `\n[error] 复制失败：${(e as Error).message}`
    }
  }
})
