import { test } from 'node:test'
import assert from 'node:assert/strict'
import { documents, questions, previewIds, previewQuestions } from './data.ts'
import preview from './preview.json' with { type: 'json' }
import { decode, mapRanks } from './bge.ts'
import { dot, norm, cosine, scan } from './vector.ts'
import { buildLexical, fuse, grade, terms } from './search.ts'
import { queryPg, withPg } from './postgres.ts'
import { connect, lookup, replaceIndex, sources } from './store.ts'

test('手算向量、边界与同分', () => {
  assert.equal(dot([3, 4], [6, 8]), 50)
  assert.equal(norm([3, 4]), 5)
  assert.equal(cosine([3, 4], [-4, 3]), 0)
  assert.equal(cosine([3, 4], [6, 8]), 1)
  assert.equal(cosine([3, 4], [-6, -8]), -1)
  for (const v of [[], [NaN], [Infinity], [0]]) assert.throws(() => cosine(v, [1]))
  assert.throws(() => dot([1, 2], [1]))
  const tied = ['B', 'A'].map((id) => ({ id, vector: [1, 0] }))
  assert.equal(scan(tied, [1, 0], 1)[0].id, 'A')
  assert.throws(() => scan(tied, [1, 0], 0))
})

test('样本、题目和预计算向量均能回到原文', () => {
  const ids = new Set(documents.map((d) => d.id))
  assert.equal(ids.size, 104)
  assert.equal(documents.length, ids.size)
  assert.equal(questions.length, 30)
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length)
  for (const q of questions) {
    assert.ok(q.refs.length > 0)
    assert.equal(new Set(q.refs).size, q.refs.length)
    assert.ok(q.refs.every((id) => ids.has(id)))
  }
  assert.deepEqual(
    preview.documents.map((d) => d.id),
    previewIds,
  )
  assert.deepEqual(
    preview.queries.map((q) => q.text),
    previewQuestions.map((q) => q.text),
  )
  for (const doc of preview.documents)
    assert.equal(doc.text, documents.find((d) => d.id === doc.id)?.text)
  for (const row of [...preview.documents, ...preview.queries]) {
    assert.equal(row.vector.length, 512)
    assert.ok(Math.abs(norm(row.vector) - 1) < 1e-5)
  }
})

test('模型下标映射、错误尺寸、漏项、越界和重复', () => {
  const rows = preview.documents
    .slice(0, 2)
    .map((d, index) => ({ index, embedding: d.vector }))
    .reverse()
  assert.deepEqual(decode(rows, 2)[0], preview.documents[0].vector)
  assert.throws(() => decode([{ index: 0, embedding: [1] }], 1))
  const sorted = [
    { index: 1, relevance_score: 9 },
    { index: 0, relevance_score: 4 },
  ]
  assert.deepEqual(
    mapRanks(sorted, ['A', 'B']).map((d) => d.id),
    ['B', 'A'],
  )
  assert.throws(() => mapRanks(sorted, ['A']))
  assert.throws(() => mapRanks([sorted[0], sorted[0]], ['A', 'B']))
  assert.throws(() => mapRanks([{ index: 1, relevance_score: 2 }], ['A']))
  assert.throws(() => mapRanks([{ index: 0, relevance_score: NaN }], ['A']))
})

test('BM25 倒排表、两榜融合、部分召回与深度截断', () => {
  assert.deepEqual(terms('摔坏了S10'), ['摔坏', '坏了', 's10'])
  const search = buildLexical([
    { id: 'A', text: '音箱' },
    { id: 'B', text: '音箱维修换新' },
  ])
  assert.equal(search('音箱')[0].id, 'A')
  assert.deepEqual(search('蓝牙'), [])
  const rows = ['A', 'B', 'C'].map((id) => ({ id, score: 1 }))
  const combined = fuse(rows.slice(0, 2), rows.slice(1))
  assert.equal(combined[0].id, 'B')
  assert.equal(combined[0].score, 1 / 61 + 1 / 62)
  assert.equal(combined[1].score, 1 / 61)
  assert.equal(combined.length, 3)
  assert.equal(grade(rows, ['B', 'D']).recall5, 0.5)
  assert.equal(grade(rows, ['B']).rr10, 0.5)
  assert.equal(grade([...Array(10).fill(rows[0]), rows[2]], ['C']).rr10, 0)
  assert.throws(() => grade(rows, []))
})

test('真实 SQLite + sqlite-vec，写失败整批回滚', () => {
  const db = connect(':memory:')
  try {
    const data = preview.documents.map((d) => ({
      ...documents.find((r) => r.id === d.id)!,
      vector: d.vector,
    }))
    replaceIndex(db, data)
    for (const q of preview.queries) {
      const expected = scan(data, q.vector, 5).map((d) => d.id)
      assert.deepEqual(
        lookup(db, 'A', q.vector, 5).map((d) => d.id),
        expected,
      )
    }
    assert.throws(() => replaceIndex(db, [data[0], data[0]]))
    assert.equal(sources(db, 'A').length, data.length)
  } finally {
    db.close()
  }
})

test('真实 PGlite + pgvector 对照四组预计算向量', async () => {
  await withPg(preview.documents, async (db) => {
    for (const { vector } of preview.queries) {
      const actual = (await queryPg(db, vector)).rows.map((d) => d.id)
      assert.deepEqual(
        actual,
        scan(preview.documents, vector, 5).map((d) => d.id),
      )
    }
  })
})
