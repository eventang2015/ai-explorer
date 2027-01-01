import { receiver } from './workflow.ts'
import { save } from '../shared/report.ts'
export default async function run() {
  const api = receiver()
  const rows = ['J1', 'J1', 'J2'].map((jobId, i) => ({
    jobId,
    delivery: i + 1,
    request: 'E-1',
    ...api.submit('甲/E-1', 'S10'),
    writes: api.count(),
  }))
  console.table(rows)
  await save('7.11', { mode: '事件回放，无 Redis', rows })
}
