import { cases, follow } from './workflow.ts'
import { save } from '../shared/report.ts'
export default async function run() {
  const rows = [...cases, ['确认', '取消', '通过'], ['确认', '通过', '通过', '超时', '核实']].map(follow)
  for (const row of rows) console.table(row.history)
  await save('7.05', { rows })
}
