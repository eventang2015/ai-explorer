import { inspect } from './crash.ts'
import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { save } from '../shared/report.ts'
export default async function run() {
  const file = await readFile('runs/7.08.json', 'utf8').catch(() => {
    throw Error('请先运行 pnpm lab 7.08')
  })
  const { dir } = JSON.parse(file)
  assert.match(dir, /^runs[\\/]replay-[a-zA-Z0-9]+$/)
  const rows = [inspect(dir, 'waiting', true), inspect(dir, 'after', true), inspect(dir, 'after', true)]
  assert.deepEqual(
    rows.map((r) => [r.state, r.count]),
    [
      ['待审批', 0],
      ['已完成', 1],
      ['已完成', 1],
    ],
  )
  console.table(rows)
  await save('7.09', { dir, rows })
}
