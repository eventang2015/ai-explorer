import { chat, localEndpoint } from '../shared/model.ts'
import { save } from '../shared/report.ts'
import { strict as assert } from 'node:assert'
export async function route(requestId: string, text: string, needsEvidence: boolean) {
  const size = needsEvidence ? 'large' : 'small'
  const answer = await chat([{ role: 'user', content: text }], { size })
  assert.equal(answer.model, localEndpoint(size).model)
  return { requestId, size, ...answer }
}
export default async function run() {
  const rows = [
    await route('A-1', '音箱坏了想换货。只输出意图类别。', false),
    await route('A-2', 'D1 规定签收发现破损需照片。申请换货要准备什么？请引述条款编号。', true),
  ]
  console.table(rows)
  await save('9.31', { rows })
}
