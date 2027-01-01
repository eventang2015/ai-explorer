import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { save } from '../shared/report.ts'
import { usage } from './score.ts'
import type { Result } from './gateway.ts'

export function traceFailure() {
  const taskId = '演示-G83'
  const spans = [
    { name: '排队', from: 0, to: 20 },
    { name: '按门店检索', from: 20, to: 55 },
    { name: '只读路由', from: 55, to: 60 },
    { name: '小模型格式错误', from: 60, to: 160, callId: 'A', input: 40, output: 8 },
    { name: '大模型重试', from: 160, to: 310, callId: 'B', input: 40, output: 12 },
    { name: '工具执行前权限已撤销，拦截', from: 310, to: 335 },
  ].map(s => ({ ...s, taskId, ms: s.to - s.from }))
  const ledger = [
    { taskId, callId: 'A', tokens: 48 },
    { taskId, callId: 'B', tokens: 52 },
  ]
  for (const record of ledger) {
    const span = spans.find(s => s.taskId === record.taskId && s.callId === record.callId)
    assert.ok(span && span.input! + span.output! === record.tokens)
  }
  const total = spans.reduce((n, s) => n + (s.input ?? 0) + (s.output ?? 0), 0)
  assert.equal(total, ledger.reduce((n, r) => n + r.tokens, 0))
  return { taskId, spans, ledger, total, elapsed: spans.at(-1)!.to, writes: 0 }
}

export default async function run() {
  const simulated = traceFailure()
  console.table(simulated.spans)
  let measured = null
  try {
    const report = JSON.parse(await readFile('runs/8.12.json', 'utf8'))
    const rows: { pass: boolean, result: Result }[] = report.second.rows
    const failure = rows.find(r => !r.pass && r.result.attempts.length > 1)
    const meter = usage(rows.flatMap(r => r.result.attempts))
    assert.deepEqual(meter, report.second.summary.meter)
    measured = { meter, failure: failure ?? null }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  await save('8.14', { simulated, measured, note: '模拟时钟中的轨迹单独展示。本机实测部分从已有 8.12 报告核对。' })
}
