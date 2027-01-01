import assert from 'node:assert/strict'
import test from 'node:test'
import { cases, same } from '../src/data/unknown.ts'
import { primer } from '../src/data/primer.ts'
import { attempts } from './unknown-web.mjs'

test('陌生样本沿用课号，原始条件必先暴露问题，替代路径也能完成', () => {
  assert.deepEqual(
    Object.keys(cases),
    primer.slice(0, -1).map((q) => q.id),
  )
  assert.deepEqual(Object.keys(cases), Object.keys(attempts))
  assert.equal(new Set(Object.values(cases).map((q) => q.setup)).size, 23)
  for (const [id, q] of Object.entries(cases)) {
    const [answers, proof, ...alts] = attempts[id]
    assert.ok(q.trial(q.fields.map((f) => f.initial)).failure, id)
    assert.ok(same(q.trial(answers).answer, proof), id)
    for (const sample of [answers, ...alts]) {
      assert.equal(q.fields.length, sample.length, id)
      for (const [i, f] of q.fields.entries())
        if (f.options) assert.ok(f.options.includes(sample[i]), id)
      const result = q.trial(sample)
      assert.ok(result.trace && result.ask && result.why, id)
      assert.equal(result.failure, '', id + ' ' + sample)
    }
  }
})

test('边界值、反例和修正后的来源逐项复核', () => {
  assert.ok(same('８１', '81'))
  assert.ok(!same('', '0'))
  assert.ok(!same('13', '12'))
  const allowed = []
  for (let n = 1; n <= 100; n++) if (!cases['0.02'].trial([String(n)]).failure) allowed.push(n)
  assert.deepEqual(allowed, [86, 87, 88, 89, 90, 91, 92, 93, 94])
  assert.ok(cases['0.19'].trial(['5', '1']).failure)
  assert.ok(cases['0.04'].trial(['ABD', '仅看线上展']).failure)
  assert.ok(cases['0.18'].trial(['双项摘要 20 片', '保留', '10']).failure)
  assert.ok(cases['0.24'].trial(['C32', '核对原请求']).failure)
  assert.equal(cases['0.21'].trial(['tools/call', '12']).answer, '6')
  assert.equal(cases['0.21'].trial(['tools/call', '13']).answer, '9')
})
