import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { approval, checkWrite, follow, receiver } from './workflow.ts'
import { race } from './7.12.ts'
test('撤销后迟到审批和重复审批不会增加调用', () => {
  assert.equal(follow(['确认', '取消', '通过']).calls, 0)
  assert.equal(follow(['确认', '通过', '通过', '超时', '通过', '核实']).calls, 1)
})
test('同号改商品冲突，换店隔离，撤权与旧版本禁止执行', () => {
  const r = receiver()
  for (const item of ['S10', 'S10', 'S11']) r.submit('甲/R', item)
  assert.equal(r.read('甲/R')?.item, 'S10')
  assert.equal(r.count(), 1)
  assert.equal(r.read('乙/R'), undefined)
  for (const row of [
    checkWrite({ ...approval, store: '乙' }),
    checkWrite({ ...approval, version: 0 }),
    checkWrite(approval, true, false),
  ])
    assert.equal(row.calls, 0)
})
test('旧代次不能覆盖', () => {
  assert.equal(race().at(-1)?.value, 'B')
  assert.equal(race(false).at(-1)?.value, 'A')
})
