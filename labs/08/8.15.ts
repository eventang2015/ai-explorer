import { save } from '../shared/report.ts'
import { stream, streamAt } from '../shared/stream.ts'
import { selection } from '../02/2.15.ts'
import { extractMessages } from '../02/orders.ts'

export function maySend(scope: '内部' | '公开合成', consent: boolean, localStatus: string) {
  return scope === '公开合成' && consent && localStatus === 'complete'
}

export default async function run() {
  const rows = [
    { scope: '内部', status: 'timeout', consent: true },
    { scope: '内部', status: 'complete', consent: true },
    { scope: '公开合成', status: 'timeout', consent: true },
    { scope: '公开合成', status: 'complete', consent: false },
    { scope: '公开合成', status: 'complete', consent: true },
  ].map(row => ({ ...row, allowed: maySend(row.scope as '内部' | '公开合成', row.consent, row.status) }))
  console.table(rows)
  // 复用 2.15 的双样本白名单，使用本课独立开关，默认仅做判定模拟。
  const selected = selection({
    ...process.env, AI_PUBLIC_SAMPLE: process.env.GATEWAY_PUBLIC_SAMPLE, AI_SEND_SAMPLE: process.env.GATEWAY_SEND_SAMPLE,
  })
  let pair = null
  if (selected) {
    const messages = extractMessages(selected.input)
    const local = await stream(messages)
    const cloud = maySend('公开合成', true, local.status) ? await streamAt(selected.endpoint, messages, {}) : null
    pair = { messages, local, cloud }
  }
  await save('8.15', { simulation: rows, pair, note: 'simulation 仅为策略回放。未主动选样并确认时不调用任何服务。' })
}
