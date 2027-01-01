import { registry, query } from './registry.ts'
import { questions } from '../04/data.ts'
import { save } from '../shared/report.ts'
export default async function run() {
  const r = registry('A')
  const order = await r.perform(query('order'))
  const policy = await r.perform({ name: 'policy', args: { question: questions[0].text } })
  console.log(order, policy)
  if (
    'error' in order ||
    !('state' in policy) ||
    policy.state !== 'answered' ||
    policy.sources.length !== questions[0].refs.length ||
    !questions[0].refs.every((ref) => policy.sources.some((s) => s.includes(ref)))
  ) {
    console.log('证据未核对通过，停止。写入次数', r.count())
    await save('6.14', { order, policy, blocked: true, count: r.count() })
    return
  }
  const rows = []
  for (const confirmed of [false, true]) {
    const p = { name: 'request', args: { orderId: 'AX1234', action: '换货', requestId: 'R0001' } }
    if (confirmed) r.confirm(p)
    const result = confirmed ? await r.perform(p) : { cancelled: true }
    rows.push({ confirmed, result, count: r.count() })
  }
  console.table(rows)
  await save('6.14', { order, policy, rows })
}
