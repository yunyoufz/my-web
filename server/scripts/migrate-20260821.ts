import { getDb } from '../db/sqlite'
import { runSeed, DEFAULT_STATS } from './seed'

// 一次性迁移（2026-08-21）：
// 1) 存量库 company_info：占位联系方式/地址 → 旧站真实值，补 stats 列数据
// 2) 插入新闻种子（幂等，news 表空才插）
async function main() {
  const db = await getDb()
  const row = db.prepare('SELECT id, contact, address, stats FROM company_info ORDER BY id DESC LIMIT 1').get() as any
  if (row) {
    const isPlaceholder = /XXXX|sales@yunyou-textile\.com/.test(row.contact || '')
    if (isPlaceholder || !row.contact) {
      db.prepare('UPDATE company_info SET contact=?, address=?, stats=? WHERE id=?').run(
        '电话：13735375088\n邮箱：61478241@qq.com\n微信：扫码联系（见联系我们页）',
        '浙江省绍兴市柯桥区华舍街道时代广场H座1801-2室',
        row.stats && row.stats !== '[]' ? row.stats : DEFAULT_STATS,
        row.id
      )
      console.log('[migrate] company_info updated')
    } else {
      console.log('[migrate] company_info 已有真实数据，跳过')
    }
  }
  await runSeed()
  console.log('[migrate] done')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
