import { test } from 'node:test'
import assert from 'node:assert/strict'
import { playback, backpressure, dag, schedule, lateWrites } from '../src/lib/architecture.ts'
test('按事件 ID 续传不重不漏', () => {
  for (let id = 1; id <= 9; id++) {
    assert.deepEqual(playback(id, 0).shown, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    assert.equal(playback(id, 1).duplicate, id)
    assert.deepEqual(playback(id, 2).missing, [id + 1])
  }
})
test('背压守恒，故障和循环不可越过审批', () => {
  for (let s = 1; s <= 10; s++) {
    const p = backpressure(s, 1, 12)
    assert.equal(p.sent, p.delivered + p.outstanding)
    assert.ok(p.outstanding <= 20)
  }
  assert.equal(backpressure(4, 2, 6).stopped, true)
  assert.equal(dag(true, false).rounds.length, 1)
  assert.equal(dag(false, false).rounds.length, 3)
  assert.match(dag(false, true).reason, /失败/)
})
test('轮转提前调度乙店，过期写入被拒绝', () => {
  assert.equal(schedule(2, 4)[1].tenant, '乙')
  assert.equal(schedule(0, 4)[1].tenant, '甲')
  assert.equal(lateWrites(9, true).value, 'B')
  assert.equal(lateWrites(9, false).value, 'A')
})
