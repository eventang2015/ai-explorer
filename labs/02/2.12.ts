import { save } from '../shared/report.ts'
import { extract } from './batch.ts'

export async function replayRepairs() {
  const input = '订单 AX5524，请换货。'
  const valid = '{"intent":"换货","orderId":"AX5524"}'
  const scenarios = [
    { name: '损坏后恢复', replies: ['{"intent":', valid] },
    { name: '完整外框可去除', replies: ['```json\n' + valid + '\n```'] },
    { name: '重试仍为非法字段', replies: ['{"intent":"撤单","orderId":123}', '{}'] },
    { name: '原文没有该订单', replies: [valid.replace('5524', '1111'), valid.replace('5524', '2222')] },
    { name: '格式正确却误判意图', replies: [valid.replace('换货', '退款')] },
  ]
  const rows = []
  for (const { name, replies } of scenarios) {
    let i = 0
    const result = await extract(input, async () => ({
      model: '模拟', finish: 'stop', text: replies[i++], elapsedMs: 0, usage: null,
    }))
    rows.push({ name, input, expected: JSON.parse(valid), ...result })
  }
  return rows
}

export default async function run() {
  const rows = await replayRepairs()
  console.table(rows.map(r => ({ name: r.name, attempts: r.attempts.length, next: r.next })))
  await save('2.12', { mode: '模拟响应，不调用模型或业务服务', rows })
}
