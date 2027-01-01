import { checkWrite, approval } from './workflow.ts'
import { save } from '../shared/report.ts'
export default async function run() {
  const rows = [
    checkWrite(approval),
    checkWrite({ ...approval, item: 'S11' }),
    checkWrite(approval, false),
    checkWrite({ ...approval, version: 2 }),
  ]
  console.table(rows)
  await save('7.13', { approval, rows })
}
