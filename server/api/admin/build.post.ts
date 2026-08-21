import { spawn } from 'node:child_process'

// POST /api/admin/build —— 触发 pnpm generate（仅 dev 使用）
// 返回构建进程日志流（简易轮询实现：启动后返回 started，前端可再查状态）
export default defineEventHandler(async (event) => {
  if (!import.meta.dev) {
    throw createError({ statusCode: 403, statusMessage: 'build only available in dev' })
  }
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

  return {
    code: done.code,
    ok: done.code === 0,
    log: done.log.slice(-4000)
  }
})
