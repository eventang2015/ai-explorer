import { chat } from '../shared/model.ts'
import { save } from '../shared/report.ts'
import { registry, query } from '../06/registry.ts'
import { strict as assert } from 'node:assert'
export default async function run() {
  const request =
    '订单 AX1234 音箱到货外壳破损，照片已上传，我要换货。请给出制度依据并告诉我是否已建单。'
  const library = [
    { id: 'D1', term: '破损', text: '签收后发现外壳破损，附照片可申请换货。' },
    { id: 'D2', term: '颜色', text: '颜色选错，请联系门店。' },
  ]
  const evidence = library.filter((row) => request.includes(row.term))
  const rows = []
  for (const path of ['单次', '检索', '工作流']) {
    const api = registry('A'),
      docs = path === '单次' ? [] : evidence
    const actions = []
    if (path === '工作流') {
      const order = await api.perform(query('order')),
        shipping = await api.perform(query('shipping'))
      actions.push(order, shipping)
      if (
        'value' in order &&
        order.value === '音箱S10' &&
        'value' in shipping &&
        shipping.value === '已签收' &&
        docs.some((d) => d.id === 'D1') &&
        request.includes('照片已上传')
      ) {
        const proposal = {
          name: 'request',
          args: { orderId: 'AX1234', action: '换货', requestId: 'R0001' },
        }
        // 这条固定教学样本另有一次人工确认事件。
        api.confirm(proposal)
        actions.push(await api.perform(proposal))
      }
    }
    const answer = await chat(
      [
        { role: 'system', content: '仅据材料回答。标注条款编号，无回执时不可声称成功。' },
        { role: 'user', content: JSON.stringify({ request, docs, actions }) },
      ],
      { size: 'large' },
    )
    rows.push({
      path,
      docs,
      actions,
      modelCalls: 1,
      toolCalls: actions.length,
      writes: api.count(),
      answer,
    })
  }
  assert.deepEqual(
    rows.map((r) => r.writes),
    [0, 0, 1],
  )
  console.table(
    rows.map(({ path, writes, modelCalls, toolCalls, answer }) => ({
      path,
      writes,
      modelCalls,
      toolCalls,
      text: answer.text,
    })),
  )
  await save('9.04', { request, library, rows })
}
