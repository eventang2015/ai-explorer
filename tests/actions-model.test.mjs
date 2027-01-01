import { test } from 'node:test'
import assert from 'node:assert/strict'
import { grade, switches, readDesign, initialReceipt, recover } from '../src/lib/assembly.ts'

test('毕业作品的六项检查会实际比较不同配置', () => {
  assert.deepEqual(
    grade([]).map((c) => c.pass),
    [false, false, false, false, false, false],
  )
  assert.deepEqual(
    grade(['tool']).map((c) => c.pass),
    [false, true, true, false, true, false],
  )
  assert.deepEqual(
    grade(['llm', 'rag', 'tool', 'workflow']).map((c) => c.pass),
    [true, true, true, true, true, false],
  )
  for (let mask = 0; mask < 2 ** switches.length; mask++) {
    const parts = switches.filter((_, i) => mask & (1 << i))
    const required = ['llm', 'rag', 'tool', 'workflow', 'harness']
    const result = grade(parts)
    assert.equal(
      result.every((c) => c.pass),
      required.every((k) => parts.includes(k)),
      parts.join(','),
    )
    const design = JSON.stringify({ parts, tested: true, version: 1, score: 6 })
    assert.equal(readDesign(design).score, result.filter((c) => c.pass).length)
  }
})

test('进度导入拒绝伪造组件、重复项、错误版本和类型，未检验不计分', () => {
  const empty = { parts: [], tested: false, score: 0 }
  const serialise = (overrides) =>
    JSON.stringify({ parts: switches, tested: true, version: 1, ...overrides })
  for (const invalid of [
    undefined,
    '{',
    'null',
    serialise({ version: 2 }),
    serialise({ tested: 1 }),
    serialise({ parts: ['tool', 'tool'] }),
    serialise({ parts: ['__proto__'] }),
  ])
    assert.deepEqual(readDesign(invalid), empty)
  assert.deepEqual(readDesign(serialise({ tested: false })), { ...empty, parts: switches })
})

test('回执丢失时用原请求号找回 R8，换号重试多出 R9', () => {
  const ledger = [initialReceipt]
  const resumed = recover(ledger, 'E1')
  assert.deepEqual(resumed, { receipts: ledger, receipt: 'R8', reused: true })
  assert.deepEqual(recover(ledger, 'E2'), { receipts: ledger, receipt: null, reused: false })
  const duplicate = recover(ledger, 'E2', 'retry')
  assert.equal(duplicate.reused, false)
  assert.equal(duplicate.receipt, 'R9')
  assert.equal(duplicate.receipts.length, 2)
  assert.equal(recover(duplicate.receipts, 'E1').receipt, 'R8')
  assert.equal(recover(duplicate.receipts, 'E2', 'retry').receipts.length, 2)
  assert.equal(ledger.length, 1)
})

import { actions, situations, simulate, limit } from '../src/lib/action-loop.ts'
import {
  assess,
  completed,
  decodeDesign,
  designSummary,
  missionKeys,
  newPortfolio,
  readPortfolio,
} from '../src/lib/assembly.ts'
import { diagram, report } from '../src/lib/design-report.ts'

test('三套任务独立验收。组件超预算或多一份权限都不能满分', () => {
  const minimum = {
    policy: ['llm', 'rag'],
    order: ['tool'],
    exchange: ['llm', 'rag', 'tool', 'workflow', 'harness'],
  }
  for (const id of missionKeys) {
    const expectedAccess = { canRead: id !== 'policy', canWrite: id === 'exchange' }
    const budget = id === 'exchange' ? 6 : 2
    for (const canRead of [true, false])
      for (const canWrite of [true, false])
        for (let mask = 0; mask < 512; mask++) {
          const parts = switches.filter((_, i) => mask & (1 << i))
          const draft = { parts, canRead, canWrite, tested: true }
          const expected =
            minimum[id].every((k) => parts.includes(k)) &&
            canRead === expectedAccess.canRead &&
            canWrite === expectedAccess.canWrite &&
            parts.length <= budget
          assert.equal(
            assess(id, draft).every((t) => t.pass),
            expected,
            id + JSON.stringify(draft),
          )
        }
  }
})

test('新旧档复算成绩。逐项进度、预算、权限与报告一致', () => {
  const old = JSON.stringify({ version: 1, parts: switches, tested: true })
  const portfolio = readPortfolio(old)
  assert.deepEqual(designSummary(old), { completed: 0, started: true, legacy: true })
  assert.deepEqual(portfolio.drafts.exchange.parts, switches)
  assert.equal(portfolio.drafts.exchange.tested, false)
  assert.deepEqual(completed(portfolio.drafts), [])
  portfolio.drafts.policy = { parts: ['llm', 'rag'], canRead: false, canWrite: false, tested: true }
  portfolio.drafts.order = { parts: ['tool'], canRead: true, canWrite: false, tested: true }
  portfolio.drafts.exchange = {
    parts: ['llm', 'rag', 'tool', 'workflow', 'harness'],
    canRead: true,
    canWrite: true,
    tested: true,
  }
  const encoded = JSON.stringify(portfolio)
  assert.ok(encoded.length < 2048)
  assert.deepEqual(designSummary(encoded), { completed: 3, started: true, legacy: true })
  assert.deepEqual(completed(readPortfolio(encoded).drafts), missionKeys)
  assert.match(diagram('exchange', portfolio.drafts.exchange), /办理换货[\s\S]+查单、提交/)
  assert.match(report(portfolio), /通过 3 \/ 3[\s\S]+S10-P@2[\s\S]+R8/)
  portfolio.drafts.exchange.canWrite = false
  const restricted = assess('exchange', portfolio.drafts.exchange)
  assert.equal(restricted.find((c) => c.name === '确认后才写').pass, false)
  assert.equal(designSummary(JSON.stringify({ ...portfolio, completed: 3 })).completed, 2)
  portfolio.drafts.policy.canWrite = 'yes'
  assert.equal(decodeDesign(JSON.stringify(portfolio)), null)
  const malformed = newPortfolio()
  malformed.drafts.order.parts = ['tool', 'tool']
  assert.equal(decodeDesign(JSON.stringify(malformed)), null)
  assert.equal(decodeDesign(JSON.stringify({ ...newPortfolio(), active: '__proto__' })), null)
  assert.equal(decodeDesign(JSON.stringify({ ...newPortfolio(), legacy: {} })), null)
})

test('模拟选路必须先观察申请号。三步到顶，超时不能假定没有旧申请', () => {
  for (const situation of situations) {
    for (const a of actions)
      for (const b of actions)
        for (const c of actions) {
          const sequence = [a, b, c, '查订单', '沿用原申请']
          const run = simulate(situation, sequence)
          const seen = sequence.slice(0, run.used)
          assert.ok(run.used <= limit)
          assert.equal(run.done || run.exhausted, true)
          assert.equal(
            run.reused,
            situation === '已有申请' &&
              seen.some(
                (action, i) => action === '沿用原申请' && seen.slice(0, i).includes('查订单'),
              ),
          )
        }
  }
  const timeout = simulate('查单超时', ['查订单'])
  assert.equal(timeout.next, '转人工核实')
  assert.ok(simulate('暂无申请', ['查订单', '查订单', '查订单']).exhausted)
  assert.ok(simulate('暂无申请', ['查订单', '查制度', '请顾客确认']).done)
})
