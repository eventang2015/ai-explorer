import test from 'node:test'
import assert from 'node:assert/strict'
import { applied } from '../src/data/applied.ts'
import { reviewCards } from '../src/data/recall.ts'
import { repeat, isDue, needsWork } from '../src/lib/recall.ts'
import { deliveries, replay, errors } from '../src/lib/evidence-path.ts'
import { release, repo, tag } from '../src/lib/links.ts'
import actions from '../src/data/action-samples.json' with { type: 'json' }
test('源码版本使用 release 标签，不能将标签名当成提交哈希', () => {
  assert.equal(release, repo + '/releases/tag/' + tag)
})
test('短语、温度多解、原文日期和条号', () => {
  const result = (id, ...args) => applied[id].evaluate(args)
  for (const s of ['不用寄，我也不想自取', '我不要寄也不自提', '我要寄，不自取'])
    assert.equal(result('0.07', s).pass, false)
  assert.ok(result('0.07', '我不寄了，改成门店自提').pass)
  for (const [t, n] of [
    ['0.6', '161'],
    ['0.5', '169'],
  ]) {
    const r = result('0.02', t, n)
    assert.ok(r.pass)
    assert.ok(r.feedback.includes(n))
  }
  assert.equal(result('0.10', '1', '0', '2').pass, false)
  assert.equal(result('0.10', '1', '1', '2').pass, true)
  for (const cite of ['2026-8', '2026 年第 8 条', '2026 版第８条'])
    assert.ok(result('0.04', '2', '2', cite).pass)
  assert.equal(result('0.04', '2', '2', '2025-8').pass, false)
})
test('独立核对每个字段的去向和每一处检索偏差', () => {
  for (const cloud of [true, false])
    for (const lookup of [true, false])
      for (const order of [true, false]) {
        const r = deliveries(cloud, lookup, [false, true, order])
        assert.deepEqual(r.warehouse, lookup && order ? ['订单编号'] : [])
        assert.deepEqual(cloud ? r.local : r.cloud, [])
        assert.deepEqual(cloud ? r.cloud : r.local, [
          '手机号',
          ...(order ? ['订单编号'] : []),
          ...(order && lookup ? ['签收状态'] : []),
        ])
      }
  const baseline = replay(-1)
  assert.equal(errors.length, 6)
  errors.forEach((_, i) => {
    const s = replay(i)
    assert.equal(
      s.steps.findIndex((step, j) => step !== baseline.steps[j]),
      s.first,
    )
    assert.notEqual(s.steps[6], baseline.steps[6])
  })
  assert.equal(actions.rows.length, 4)
  assert.ok(actions.rows.every((r) => r.reply && r.retry && r.expected && r.record))
})
test('24 张回忆卡，模拟时间到期、提前练习、失败重排及三轮结束', () => {
  assert.equal(new Set(reviewCards.map((x) => x[1])).size, 24)
  const day = 86400000
  let r = { nextRecall: day }
  assert.deepEqual(repeat(r, true, day - 1), {})
  assert.equal(isDue(r, day), true)
  r = repeat(r, true, day)
  assert.equal(r.nextRecall, 4 * day)
  r = repeat(r, false, 4 * day)
  assert.equal(r.nextRecall, 5 * day)
  assert.ok(needsWork(r))
  r = repeat(r, true, 5 * day)
  r = repeat(r, true, 8 * day)
  assert.equal(r.nextRecall, 15 * day)
  assert.equal(repeat(r, true, 15 * day).nextRecall, 0)
  assert.equal(isDue({}, day), false)
})
