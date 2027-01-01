import test from 'node:test'
import assert from 'node:assert/strict'
import { training, tickets, fields, predict, match } from '../src/lib/vote.ts'
test('规则分流的六条基线', () => {
  const rules = ['换', '退款'].map((text, i) => ({ text, label: ['换货', '退款'][i] }))
  assert.equal(tickets.filter((t) => match(t.text, rules).label === t.label).length, 3)
  assert.deepEqual(
    [tickets[2], tickets[5]].map((t) => match(t.text, rules.toReversed()).label),
    ['退款', '退款'],
  )
})
test('相同表示造成相同预测，扩充数据也不能修复', () => {
  for (const n of [5, 6, 7])
    for (const i of [2, 5]) {
      const r = predict(tickets[i].text, training.slice(0, n), fields.slice(0, 2))
      assert.equal(r.label, ['退款', '人工处理', '换货'][n - 5])
      assert.deepEqual(r.counts, [n - 4, 2])
    }
  const f = ['换', '退款', '不想换']
  assert.deepEqual(
    [tickets[2].text, tickets[5].text, '别给我换了，麻烦退款。', '声音小'].map(
      (t) => predict(t, training, f).label,
    ),
    ['退款', '换货', '换货', '人工处理'],
  )
})
