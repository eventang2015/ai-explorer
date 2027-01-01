import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pairs } from '../src/lib/contrast-lab.ts'
import {
  incident,
  proposals,
  broken,
  clean,
  inspectMessages,
  safeguards,
  applyBook,
  decodeHandbook,
} from '../src/lib/field-tests.ts'
test('每组概念都能组合两项条件，追踪证据和结果变化', () => {
  assert.equal(new Set(pairs.map((p) => p.key)).size, 11)
  for (const pair of pairs) {
    const states = [
      [false, false],
      [false, true],
      [true, false],
      [true, true],
    ].map((input) => pair.show(...input))
    assert.equal(new Set(states.map((state) => state.join('|'))).size, 4, pair.title)
  }
  const sample = (key, a, b) => pairs.find((p) => p.key === key).show(a, b)[2]
  assert.equal(sample('tool-mcp', true, false), sample('tool-mcp', false, false))
  assert.match(sample('tool-mcp', true, true), /没有可调用/)
  assert.match(sample('prompt-context', true, false), /没有可核实/)
  assert.match(sample('memory-rag', false, true), /提供型号/)
  assert.equal(sample('embedding-db', true, false), sample('embedding-db', true, true))
  assert.notEqual(sample('embedding-db', true, false), sample('embedding-db', false, false))
  assert.match(sample('api-tool', true, true), /超时/)
  assert.match(sample('skill-workflow', true, false), /错误写入/)
  assert.match(sample('skill-workflow', false, true), /写入 0/)
  assert.match(sample('rag-tuning', false, true), /依据 · 不足/)
})
test('教学评分按不同命中词计数，重复关键词不能刷分', () => {
  assert.equal(proposals('业务').winner, '查制度')
  assert.equal(proposals('查询订单订单订单').winner, '并列，先澄清')
  assert.equal(proposals('订单签收状态').winner, '查订单')
})
test('工具清单场景的单项缺失和相邻消息颠倒均不能通过', () => {
  assert.match(inspectMessages(clean), /已修复/)
  for (const bad of Object.values(broken)) assert.doesNotMatch(inspectMessages(bad), /已修复/)
  for (const x of clean) {
    assert.match(inspectMessages(clean.filter((n) => n !== x)), /缺少消息/)
    if (x > 0) {
      const order = [...clean]
      order.splice(x - 1, 2, x, x - 1)
      assert.match(inspectMessages(order), /顺序不符/)
    }
  }
})
test('模板替换匹配类别和占位符，保留写死的单号供读者对照', () => {
  const book = decodeHandbook(
    JSON.stringify({
      title: '查验',
      scope: '换货',
      text: '固定 AX1234 · [单号] [条款] [要求] [状态]',
    }),
  )
  assert.match(applyBook(book, 1), /AX1234 · AX1235 S10-P@2.*面单.*未提交/)
  assert.match(applyBook(book, 2), /跳过/)
  assert.equal(decodeHandbook('{}'), null)
  assert.equal(decodeHandbook(JSON.stringify({ ...book, text: 'x'.repeat(361) })), null)
})
test('单独撤销一项保障时，权限、确认、查回执、日志和预算的作用不同', () => {
  const variant = safeguards.map((s) => [incident(s, true), incident(s, false)])
  for (const i of [0, 1])
    assert.deepEqual(
      variant[i].map((r) => r.count),
      [0, 1],
    )
  assert.deepEqual(
    variant[2].map((r) => r.lookups),
    [1, 0],
  )
  assert.deepEqual(
    variant[3].map((r) => r.lookups),
    [2, 5],
  )
  assert.deepEqual(
    variant[4].map((r) => r.count),
    [1, 2],
  )
  assert.deepEqual(
    variant[5].map((r) => r.count),
    [1, 1],
  )
  assert.deepEqual(
    variant[5].map((r) => r.logs.length),
    [3, 0],
  )
})
