import test from 'node:test'
import assert from 'node:assert/strict'
import { primer } from '../src/data/primer.ts'
import { independent, unsure } from '../src/data/independent.ts'
import { challenges } from '../src/data/challenges.ts'

const entries = Object.entries(independent)
const selected = (id) => {
  const q = independent[id]
  return q.answer.map((index) => q.items[index])
}

test('24 个独立挑战与犹豫提示使用稳定课号，题型均衡，没有重复主问题', () => {
  const ids = primer.map((q) => q.id).sort()
  assert.deepEqual(Object.keys(independent).sort(), ids)
  assert.deepEqual(Object.keys(unsure).sort(), ids)
  assert.equal(new Set(Object.values(unsure)).size, ids.length)
  const prompts = new Set(primer.flatMap((q) => [q.guess, q.check, challenges[q.id].transfer[0]]))
  for (const kind of ['multi', 'repair', 'order', 'match']) {
    assert.equal(entries.filter(([, q]) => q.kind === kind).length, 6)
  }
  for (const [id, q] of entries) {
    assert.ok(!prompts.has(q.ask), id)
    prompts.add(q.ask)
    assert.ok(
      [q.ask, q.why, q.hint, unsure[id], ...q.items].every((s) => s.trim()),
      id,
    )
    assert.notEqual(q.hint, q.why, id)
    assert.notEqual(unsure[id], q.hint, id)
    assert.ok(!q.hint.includes(q.why), id)
    assert.equal(new Set(q.items).size, q.items.length, id)
    assert.equal(new Set(q.answer).size, q.answer.length, id)
    assert.ok(
      q.answer.every((n) => Number.isInteger(n) && n >= 0 && n < q.items.length),
      id,
    )
  }
})

test('配对一一对应，排序给出乱序，修复和多选使用升序零基索引', () => {
  for (const [id, q] of entries) {
    const { kind, items, answer, slots } = q
    if (kind === 'order' || kind === 'match') {
      const expected = items.map((_, i) => i)
      assert.deepEqual(
        [...answer].sort((a, b) => a - b),
        expected,
        id,
      )
      assert.notDeepEqual(answer, expected, id)
      if (kind === 'order') {
        assert.ok(items.length >= 3 && items.length <= 5, id)
      } else {
        assert.equal(slots.length, items.length, id)
        assert.equal(new Set(slots).size, items.length, id)
        assert.ok(
          slots.every((label) => label.trim()),
          id,
        )
      }
    } else {
      assert.deepEqual(
        answer,
        [...answer].sort((a, b) => a - b),
        id,
      )
      assert.ok(items.length >= 4 && items.length <= 6, id)
      assert.ok(kind === 'repair' ? answer.length === 2 : [2, 3].includes(answer.length), id)
    }
    if (kind !== 'match') assert.equal(slots, undefined, id)
  }
})

test('按题意独立复算纠错、词表、窗口余量和三个候选距离', () => {
  const repair = 3 - 1
  const returned = 2 + 1
  assert.ok(returned > repair)
  assert.match(selected('0.07').join(' '), /维修两票、退货三票/)
  assert.match(selected('0.07').join(' '), /帮我修.*退货/)
  const table = { 借: 12, 书: 31, 借书: 46 }
  const source = '借书借书'
  const chars = [...source].map((x) => table[x])
  const words = source.match(/借书/g).map((x) => table[x])
  for (const units of [chars, words])
    assert.ok(selected('0.15').some((s) => s.includes(units.join('、'))))
  assert.equal(chars.length - words.length, 2)
  const capacity = 100 - 20 - 20 - 10
  assert.equal(capacity, 45 + 5)
  assert.ok(capacity < 45 + 30)
  assert.match(selected('0.18').join(' '), /50 个词元/)
  assert.match(selected('0.18').join(' '), /摘要刚好装满/)
  const distance = (label) => {
    const [x, y] = label.match(/\d+/g).map(Number)
    return Math.hypot(x - 2, y - 2)
  }
  assert.deepEqual(selected('0.19').map(distance), [1, 3, 4])
})

test('故障和修复能成对匹配，回到原业务记录判断是否处理成功', () => {
  for (const [id, reason, repair] of [
    ['0.14', /额外开销/, /运行余量/],
    ['0.02', /号码都改/, /同一个/],
    ['0.12', /整条路径/, /查询送出/],
    ['0.17', /空白信息/, /注明待定/],
    ['0.04', /前半段/, /相邻片段/],
    ['0.24', /当成新事/, /K1/],
  ]) {
    const answer = selected(id)
    assert.ok(
      answer.some((text) => reason.test(text)),
      id,
    )
    assert.ok(
      answer.some((text) => repair.test(text)),
      id,
    )
  }
  assert.match(selected('0.20').join(' → '), /提案.*核对.*调用.*回执.*报告/)
  assert.match(selected('0.05')[2], /新增申请数/)
})

import { stops } from '../src/data/stops.ts'
import { applied } from '../src/data/applied.ts'
import { scenarios } from './applied-web.mjs'

test('每讲和五组回顾给出逐项诊断，配对与排序按目标行提供提示', () => {
  assert.deepEqual(Object.keys(stops), ['0.08', '0.10', '0.12', '0.04', '0.06'])
  for (const [id, q] of [...entries, ...Object.entries(stops)]) {
    assert.equal(q.diagnose.length, q.items.length, id)
    assert.equal(new Set(q.diagnose).size, q.items.length, id)
    assert.ok(
      q.diagnose.every((s) => s.trim() && s !== q.why && s !== q.hint),
      id,
    )
    if (q.back)
      assert.ok(
        primer.some((p) => p.id === q.back),
        id,
      )
  }
  assert.match(independent['0.07'].diagnose[2], /一栏/)
  assert.match(stops['0.10'].diagnose[2], /分数/)
  assert.match(stops['0.04'].diagnose[1], /书名/)
})

test('前 23 讲跨场景实操不接受空白方案，正确输入可过，少改任一必要条件均不通过', () => {
  assert.deepEqual(
    Object.keys(applied),
    primer.slice(0, -1).map((p) => p.id),
  )
  assert.deepEqual(Object.keys(scenarios), Object.keys(applied))
  for (const [id, q] of Object.entries(applied)) {
    const before = q.fields.map((f) => f.value)
    const solved = scenarios[id]
    assert.equal(solved.length, before.length, id)
    assert.ok(!q.evaluate(before).pass, id)
    assert.ok(q.evaluate(solved).pass, id)
    for (const [i, s] of solved.entries()) {
      if (s === before[i]) continue
      const altered = solved.with(i, before[i])
      const trial = q.evaluate(altered)
      assert.equal(trial.pass, false, id + ' 字段 ' + i)
      assert.ok(trial.feedback.trim() && trial.view.length, id)
    }
  }
})

test('自拟反例、等待边界、容量和原单恢复均能拒绝看似正确的方案', () => {
  const check = (id, ...args) => applied[id].evaluate(args).pass
  assert.ok(check('0.07', '请不要寄，我自己取'))
  assert.ok(!check('0.07', '别寄，也不要自取'))
  assert.ok(check('0.16', '1', 'P28', '120'))
  assert.ok(check('0.16', '1', 'P28', '150'))
  assert.ok(!check('0.16', '1', 'P28', '160'))
  assert.ok(!check('0.16', '1', 'P82', '120'))
  assert.ok(!check('0.18', '2', '0', '19'))
  assert.ok(!check('0.03', '2', '0', '1'))
  assert.ok(!check('0.24', '0', '1', '1'))
  assert.ok(!check('0.21', '4', '4'))
})
