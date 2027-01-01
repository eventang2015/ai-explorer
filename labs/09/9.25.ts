import { strict as assert } from 'node:assert'
import { save } from '../shared/report.ts'
export default async function run() {
  let current = { version: 1, prompt: '先查单', tools: ['order', 'request'] }
  const begin = (id: string) => ({ id, config: structuredClone(current) })
  const old = begin('旧单'),
    blocked = begin('旧单乙')
  current = { version: 2, prompt: '仅查制度', tools: ['policy'] }
  let allowed = true
  const resume = (task: typeof old) => ({
    ...task,
    canSubmit: allowed && task.config.tools.includes('request'),
    allowed,
  })
  const rows = [resume(old), resume(begin('新单'))]
  allowed = false
  rows.push(resume(blocked))
  assert.deepEqual(
    rows.map((x) => x.canSubmit),
    [true, false, false],
  )
  console.table(rows)
  await save('9.25', { rows })
}
