import assert from 'node:assert/strict'
import test from 'node:test'
import { primer } from '../src/data/primer.ts'
import { complete, overview, firstChoice } from '../src/lib/primer-progress.ts'
import { retrieve } from '../src/lib/policy-demo.ts'

test('两组单选各半，同一讲的两题没有固定对应关系', () => {
  const pairs = primer.map((_, i) => [false, true].map((t) => Number(firstChoice(i, t))).join(''))
  for (const key of ['00', '11', '10', '01'])
    assert.equal(pairs.filter((pair) => pair === key).length, 6)
})

test('只浏览末讲、旧版十二讲全过、仅换场景未通过和结课分开处理', () => {
  const rows = primer.map(() => ({}))
  rows.at(-1).visited = 123
  assert.deepEqual(overview(rows), {
    next: 0,
    last: 23,
    counts: [0, 0, 0],
    finished: 0,
    label: '从第 1 讲开始',
  })
  for (const [i, q] of primer.entries()) if (Number(q.id.slice(2)) <= 12) rows[i].quiz = true
  assert.deepEqual(overview(rows).counts, [0, 12, 0])
  assert.equal(overview(rows).finished, 0)
  assert.equal(overview(rows).next, 0)
  for (const r of rows) Object.assign(r, { quiz: true, operated: true, transfer: true })
  assert.equal(overview(rows).next, -1)
  rows[3].transfer = false
  assert.equal(complete(rows[3]), false)
  assert.equal(overview(rows).next, 3)
  assert.equal(overview(rows).finished, 23)
})

test('检索中，同一生效版本只保留前半段会漏掉外箱，补齐后恢复', () => {
  const half = retrieve(0, true, false, true),
    full = retrieve(0, true, false, false)
  assert.equal(half.source, full.source)
  assert.equal(half.source, 'S10-P@2')
  assert.doesNotMatch(half.answer, /外箱/)
  assert.match(full.answer, /外箱/)
  assert.deepEqual(retrieve(1, true, false, true).source, '')
  assert.equal(retrieve(2, true, false, true).answer, retrieve(2, true, false, false).answer)
})
