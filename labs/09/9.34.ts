import { save } from '../shared/report.ts'
import { strict as assert } from 'node:assert'
export default async function run() {
  const outbound: { category: string; language: string }[] = []
  const rows = [false, true].map((allow) => {
    const ticket = { category: '破损', language: '中文', order: 'AX1234', note: '门店内部备注', allow }
    if (ticket.allow) outbound.push({ category: ticket.category, language: ticket.language })
    return { allow, local: '超时', decision: allow ? '模拟云端' : '转人工', sent: outbound.length }
  })
  assert.equal(rows[0].sent, 0)
  assert.deepEqual(Object.keys(outbound[0]), ['category', 'language'])
  console.log({ rows, outbound })
  await save('9.34', { mode: '仅记录，无网络', rows, outbound })
}
