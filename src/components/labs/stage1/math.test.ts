import assert from 'node:assert/strict'
import test from 'node:test'
import {
  classify,
  initialWeights,
  tickets,
  descent,
  multiply,
  bpe,
  distances,
  softmax,
  sum,
  attend,
  predict,
  greedy,
  sample,
  choose,
  kv,
  end,
} from './math.ts'
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-10, a + ' ≠ ' + b)

test('1.02 · 分界点与缺失特征', () => {
  assert.deepEqual(
    [0, 1, 2].map((w) => classify(tickets[0], [1, -2, w, 0]).decision),
    ['退款', '转人工', '换货'],
  )
  assert.equal(classify(tickets[1], [1, -2, 2, 0]).sum, -1)
  assert.equal(classify(tickets[2], initialWeights).sum, 0)
  assert.equal(classify(' ', [1, -2, 2, 2]).decision, '转人工')
})
test('1.03 · 收敛、震荡与发散', () => {
  assert.deepEqual(
    descent(0.5, 3).map((p) => p.loss),
    [2, 0.5, 0.125, 0.03125],
  )
  assert.deepEqual(
    descent(2, 3).map((p) => p.w),
    [0, 4, 0, 4],
  )
  assert.ok(descent(2.5, 3)[3].loss > 2)
  assert.equal(descent(1, 3)[1].loss, 0)
})
test('1.04 · 逐行逐列与形状错误', () => {
  assert.deepEqual(
    multiply(
      [
        [1, 1, 1],
        [1, 1, 0],
      ],
      [
        [1, 0],
        [0, 2],
        [2, -1],
      ],
    ),
    [
      [3, 1],
      [1, 2],
    ],
  )
  assert.throws(() => multiply([[1, 2]], [[1]]))
})
test('1.05 · 只在词内合并，平局依首次出现，重叠只合一次', () => {
  const steps = bpe('换货 换货 退款', '换货退款')
  assert.equal(steps[0].pairs[0].count, 2)
  assert.deepEqual(steps[2].encoded, [['换货', '退款']])
  assert.equal(bpe('退款 换货', '')[0].pairs[0].a, '退')
  assert.deepEqual(bpe('哈哈哈', '哈哈哈')[1].words, [['哈哈', '哈']])
  assert.deepEqual(bpe('', '换')[0].pairs, [])
})
test('1.06 · 中垂线上等距', () => {
  const [a, b] = distances(4, 4)
  assert.equal(a, b)
  close(distances(3, 5)[0], Math.sqrt(2))
  close(distances(5, 3)[1], Math.sqrt(2))
})
test('1.07 · 平移不变，避免大数溢出', () => {
  const p = softmax([2, 1, 0])
  assert.deepEqual(p, softmax([1002, 1001, 1000]))
  close(sum(p), 1)
  close(p[0], 0.665240955775)
})
test('1.08 · 缩放点积与加权和', () => {
  const { scores, weights, output } = attend(
    [1, 0],
    [
      [2, 0],
      [0, 2],
    ],
    [
      [2, 0],
      [0, 1],
    ],
  )
  assert.deepEqual(scores, [2, 0])
  close(weights[0], 0.804429682507)
  close(output[0], 2 * weights[0])
  close(output[1], 1 - weights[0])
})
test('1.09 · 改值不改权重，屏蔽后续位置', () => {
  const q = [1, 0],
    keys = [
      [2, 0],
      [0, 2],
    ],
    v = [
      [2, 0],
      [0, 1],
    ]
  const a = attend(q, keys, v),
    b = attend(q, keys, [
      [0, 0],
      [0, 1],
    ])
  assert.deepEqual(a.weights, b.weights)
  assert.notDeepEqual(a.output, b.output)
  assert.deepEqual(attend(q, keys, v, 1).weights, [1, 0])
})
test('1.10 · 前缀重算、结束与步数上限', () => {
  assert.equal(predict([])[0].p, 0.6)
  assert.deepEqual(greedy([], 4), ['请', '提供', '凭证', end])
  assert.deepEqual(greedy(['已'], 3), ['已', '收到', '申请'])
  assert.deepEqual(predict(greedy([], 4)), [])
})
test('1.11 · 候选筛选顺序，边界落在右侧区间', () => {
  const logits = [3, 2, 1, 0]
  assert.equal(sample(logits, 1, 4, 0.8).final.filter(Boolean).length, 2)
  assert.equal(sample(logits, 1, 2, 0.7).final.filter(Boolean).length, 1)
  assert.equal(sample(logits, 1, 4, 0.7).final.filter(Boolean).length, 2)
  assert.equal(choose([0.5, 0.5], 0.5), 1)
  assert.equal(choose([0, 0.5, 0.5], 0), 1)
  for (const t of [0.25, 1, 2]) close(sum(sample(logits, t, 4, 1).final), 1)
})
test('1.12 · 单位换算、上下文与并发', () => {
  const base = kv(1024, 24, 2, 64, 2, 1)
  assert.deepEqual(base, { perToken: 12288, total: 12582912, mib: 12 })
  assert.equal(kv(2048, 24, 2, 64, 2, 1).mib, 24)
  assert.equal(kv(1024, 24, 2, 64, 2, 2).mib, 24)
  assert.equal(kv(0, 24, 2, 64, 2, 2).total, 0)
})
