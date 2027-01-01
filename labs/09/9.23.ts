import { strict as assert } from 'node:assert'
import { save } from '../shared/report.ts'
import { receiver } from '../07/workflow.ts'
const deps: Record<string, string[]> = {
  order: [],
  policy: [],
  review: ['order', 'policy'],
  write: ['review'],
}
export function runner() {
  const done = new Set<string>(),
    api = receiver()
  let stopped = false,
    calls = 0
  return (decision?: boolean) => {
    const executed = []
    for (const [node, requires] of Object.entries(deps)) {
      if (stopped || done.has(node) || !requires.every((n) => done.has(n))) continue
      if (node === 'review' && decision === undefined) break
      if (node === 'review' && !decision) {
        stopped = true
        break
      }
      if (node === 'write') {
        calls++
        api.submit('甲/E-1', 'S10')
      }
      done.add(node)
      executed.push(node)
    }
    return {
      executed,
      completed: [...done],
      status: stopped ? '已拒绝' : done.has('write') ? '完成' : '暂停',
      calls,
      writes: api.count(),
    }
  }
}
export default async function run() {
  const flow = runner(),
    other = runner()
  const rows = [flow(), flow(true), flow(true), other(false), other(true)]
  assert.deepEqual(
    rows.map((r) => r.calls),
    [0, 1, 1, 0, 0],
  )
  console.table(rows)
  await save('9.23', { deps, rows })
}
