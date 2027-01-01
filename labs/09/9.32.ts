import { simulate } from '../08/8.09.ts'
import { save } from '../shared/report.ts'
import { strict as assert } from 'node:assert'
export default async function run() {
  const backup = [{ after: 200, text: '重新核对', end: 'complete' as const }]
  const timeout = [{ after: 300, end: 'timeout' as const }]
  const rows = [
    simulate(600, [timeout, backup]),
    simulate(400, [timeout, backup]),
    simulate(600, [
      [
        { after: 100, text: '可以' },
        { after: 100, end: 'disconnected' },
      ],
      backup,
    ]),
    simulate(600, [timeout, timeout]),
  ]
  // 本组只有第二次尝试会耗尽总预算，未到达的事件不会写入 trace。
  const report = rows.map((row) => ({
    ...row,
    retries: row.status === 'budget' ? 1 : (row.trace.at(-1)?.attempt ?? 0),
  }))
  assert.deepEqual(
    rows.map((r) => r.status),
    ['complete', 'budget', 'partial', 'timeout'],
  )
  assert.equal(rows[2].visible, '可以')
  console.table(report)
  await save('9.32', { mode: '模拟时钟，最多一个备选端点', report })
}
