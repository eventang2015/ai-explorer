import test from 'node:test'
import assert from 'node:assert/strict'
import { compare, polar, winner, order, defaultQuery, scanFrames, graphSearch } from './geometry.ts'
import { texts, lookup, postings, bm25, fuse, first, second } from './rank.ts'
import { split, reference, evidence, version, code } from './evidence.ts'
test('4.01 · 角度分界，零长度无方向', () => {
  for (const n of [1, 2, 4]) {
    const q = polar(45, n)
    assert.equal(winner(compare(q, [5, 0]).cosine, compare(q, [0, 5]).cosine), '并列')
  }
  assert.equal(compare(polar(45, 0), [1, 0]).cosine, null)
})
test('4.02 · 放大不改变余弦，但改变距离和点积', () => {
  assert.deepEqual(compare([1, 0], [3, 0]), { cosine: 1, dot: 3, distance: 2 })
  assert.equal(compare([1, 0], [1, 1]).distance, 1)
})
test('4.03 · KNN 每一帧都等于已经访问点的前 K 项', () => {
  for (let h = 0; h <= 6; h++)
    for (let k = 1; k <= 6; k++) {
      for (const frame of scanFrames([8, h], k)) {
        const reference = order([8, h])
          .filter((r) => frame.visited.includes(r.id))
          .slice(0, k)
        assert.deepEqual(frame.best, reference)
      }
    }
  assert.deepEqual(
    order(defaultQuery).map((h) => h.id),
    ['F', 'E', 'D', 'C', 'B', 'A'],
  )
})
test('4.04 · 底层容量改变提前结束位置', () => {
  const small = graphSearch(defaultQuery, 1).at(-1)!,
    large = graphSearch(defaultQuery, 2).at(-1)!
  assert.equal(small.kept[0], 'D')
  assert.equal(small.seen.includes('F'), false)
  assert.equal(large.kept[0], 'F')
  assert.equal(large.seen.length, 6)
})
test('4.05 · 倒排索引与交并', () => {
  assert.deepEqual(postings(texts).get('换货'), ['P', 'T', 'N'])
  assert.deepEqual(lookup(texts, '摔坏 换货', true), [])
  assert.deepEqual(lookup(texts, '摔坏 换货', false), ['P', 'T', 'N'])
  assert.deepEqual(lookup(texts, '照片 照片', true), ['P'])
  assert.deepEqual(lookup(texts, ' ', true), [])
})
test('4.06 · BM25 词频饱和与文档长度', () => {
  const base = bm25(1, 10, 0.75)
  assert.equal(base.records[1].gain, 1.375)
  const r = bm25(2, 20, 0.75)
  assert.ok(Math.abs(r.records[0].norm - 1.65) < 1e-9)
  assert.ok(r.records[0].score < r.records[1].score)
  assert.equal(bm25(0, 10, 0.75).df, 1)
})
test('4.07 · RRF 单榜时不补名次', () => {
  const rows = fuse(first, second, 60)
  assert.equal(rows[0].id, 'S10-P')
  assert.equal(rows.find((d) => d.id === 'S11-P')?.score, 1 / 62)
  assert.equal(fuse(first.slice(0, 1), second.slice(0, 1), 60)[0].id, 'S10-N')
})
test('5.01 · 原文、索引、召回、提示与引用', () => {
  assert.equal(reference.version, 2)
  assert.equal(evidence(0).citation, code(reference.id))
  for (let i = 1; i <= 4; i++) {
    assert.equal(evidence(i).failure, i)
    assert.equal(evidence(i).citation, undefined)
  }
})
test('5.02 · 切块失败、重叠修复、步长边界', () => {
  for (const size of [24, 28])
    assert.equal(
      split(size, 0).some((p) => p.complete),
      false,
    )
  const rows = split(28, 16)
  assert.equal(rows[1].start, 13)
  assert.equal(rows[1].complete, true)
  assert.equal(
    rows.reduce((n, r) => n + r.end - r.start + 1, 0),
    75,
  )
  assert.throws(() => split(10, 10))
})
test('5.03 · 相同答复的两种成因', () => {
  const a = evidence(2),
    b = evidence(3)
  assert.deepEqual(a.stages[2], b.stages[2])
  assert.notDeepEqual(a.stages[1], b.stages[1])
  assert.equal(a.reply, b.reply)
})
test('5.04 · 生效日含，失效日不含，存在歧义停止', () => {
  assert.equal(version(14, 15, 15, false).chosen, 1)
  assert.equal(version(15, 15, 15, false).chosen, 2)
  assert.equal(version(14, 14, 15, false).chosen, 0)
  assert.equal(version(15, 16, 15, false).chosen, 0)
  assert.equal(version(15, 15, 15, true).chosen, 0)
})
