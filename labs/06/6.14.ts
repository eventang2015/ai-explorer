import { loadSkill } from './skill.ts'
import { registry, query } from './registry.ts'
import { questions } from '../04/data.ts'
import { save } from '../shared/report.ts'
export default async function run() {
  for (const input of ['查退款进度', '到货破损想换货', '不换货，想退款']) {
    const card = await loadSkill(input)
    console.log(input, card.name, card.description, card.body || '未载入正文')
  }
  console.log('以上仅演示按字面加载。下面独立回放已标注的换货工单。')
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
