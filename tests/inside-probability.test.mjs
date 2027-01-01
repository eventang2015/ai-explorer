import test from 'node:test'
import assert from 'node:assert/strict'
import { distribution, percent } from '../src/components/inside-probability.ts'

test('候选得分可为负，统一平移不应改变概率，等分时平分', () => {
  for (const base of [-1000, 0, 1000]) {
    const { probabilities: p } = distribution([base + 9, base + 1], 1)
    assert.deepEqual(p.map(percent), ['99.966%', '0.034%'])
    assert.deepEqual(distribution([base, base], 0.1).probabilities, [0.5, 0.5])
  }
  assert.deepEqual(distribution([0, 1], 1).probabilities.map(percent), ['26.894%', '73.106%'])
})
test('十张票近似与真实计算分开，降温只提高领先项概率', () => {
  const scores = [Math.log(7), Math.log(3)]
  assert.deepEqual(distribution(scores, 1).probabilities.map(percent), ['70%', '30%'])
  assert.deepEqual(distribution(scores, 0.4).probabilities.map(percent), ['89.266%', '10.734%'])
  for (const pair of [scores, [9, 1]]) {
    let previous = 1
    for (let tick = 1; tick <= 20; tick++) {
      const {
        probabilities: [a, b],
      } = distribution(pair, tick / 10)
      assert.ok(a <= previous && b > 0 && Math.abs(a + b - 1) < 1e-12)
      for (const p of [a, b]) assert.doesNotMatch(percent(p), /^(0|100)%$/)
      previous = a
    }
  }
})
