import { simulate, inspect } from '../07/crash.ts'
import { save } from '../shared/report.ts'
import { strict as assert } from 'node:assert'
export default async function run() {
  const { dir, rows } = simulate(['before', 'after'])
  const recovered = rows.map((r) => inspect(dir, r.point, true))
  const repeat = rows.map((r) => inspect(dir, r.point, true))
  assert.deepEqual(
    rows.map((r) => r.count),
    [0, 1],
  )
  assert.ok([...recovered, ...repeat].every((r) => r.count === 1 && r.state === '已完成'))
  console.table([...rows, ...recovered, ...repeat])
  await save('9.39', { dir, rows, recovered, repeat })
}
