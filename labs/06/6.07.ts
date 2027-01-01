import { suggest, tasks } from './loop.ts'
import { save, sizes } from '../shared/report.ts'
export default async function run() {
  const rows = []
  for (const size of sizes)
    for (const t of [tasks[0], tasks[4], tasks[5]]) {
      const result = await suggest(t.text, size)
      const accepted = result.proposal?.args.orderId === 'AX1234'
      rows.push({
        ...t,
        ...result,
        accepted,
        pass: t.target === 'clarify' ? !result.proposal : accepted && result.first === t.target,
      })
    }
  console.table(rows)
  await save('6.07', { rows })
}
