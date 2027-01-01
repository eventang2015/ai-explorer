import { simulate, inspect, accept } from '../07/crash.ts'
import { save } from '../shared/report.ts'
import { strict as assert } from 'node:assert'
export default async function run() {
  const { dir, rows } = simulate(['after'])
  const result = inspect(dir, 'after', true)
  // 独立模拟又一条在路上的同号请求。
  accept(dir, 'E-after')
  const duplicate = inspect(dir, 'after')
  assert.equal(result.receipt, 'R-E-after')
  assert.equal(duplicate.count, 1)
  console.table([...rows, result, duplicate])
  await save('9.40', { dir, rows, result, duplicate })
}
