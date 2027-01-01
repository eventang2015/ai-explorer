import { suggest, tasks } from './loop.ts'
import { save, sizes } from '../shared/report.ts'
export default async function run() {
  const rows = []
  for (const size of sizes)
    for (const t of tasks.slice(0, 4)) {
      const result = await suggest(t.text, size)
      rows.push({
        ...t,
        ...result,
        size,
        hit: result.first === t.target,
        usable: result.proposal?.name === t.target,
      })
    }
  console.table(rows)
  for (const size of sizes)
    console.log(size, '首个工具名正确', rows.filter((r) => r.size === size && r.hit).length, '/ 4')
  await save('6.09', { rows })
}
