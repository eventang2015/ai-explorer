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
