import { test } from 'node:test'
import assert from 'node:assert/strict'
import { limits, queue, bill, budget } from '../src/lib/capacity.ts'
test('双限额取较小可用数，失败计入费用', () => {
  assert.equal(limits(61, 100).accepted, 60)
  assert.equal(limits(40, 1000).accepted, 30)
  assert.equal(limits(61, 500).reason, '两项同时不足')
  assert.equal(bill(800, 200, 2, 6, 1).total, 5.6)
})
test('队列不丢单，零缓冲仍允许空闲执行位直接领取', () => {
  for (const n of [0, 1, 10, Infinity]) {
    const q = queue(5, 2, 1, n)
    assert.equal(q.log.length + q.rejected, 25)
    assert.ok(q.peak <= n)
  }
  assert.equal(queue(5, 2, 0, 0).log.length, 6)
})
test('待核账不释放余额', () => {
  for (const n of [0, 1, 2]) {
    const { free, hold, spent } = budget(n)
    assert.equal(free + hold + spent, 10)
  }
  assert.equal(budget(2).hold, 8)
})
