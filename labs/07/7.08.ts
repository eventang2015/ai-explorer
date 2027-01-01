import { simulate } from './crash.ts'
import { save } from '../shared/report.ts'
export default async function run() {
  const r = simulate(['waiting', 'after'])
  console.table(r.rows)
  await save('7.08', r)
}
