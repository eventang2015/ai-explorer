import { test } from 'node:test'
import assert from 'node:assert/strict'
import { documents, questions } from '../04/data.ts'
import { connect, lookup, replaceIndex } from '../04/store.ts'
import { split } from './chunks.ts'
import { prompt, render, retrieve } from './pipeline.ts'
import { audit, evaluate, summarize } from './evaluate.ts'
import { expand } from './5.09.ts'
import { classify } from './5.11.ts'
import { minimize } from './5.14.ts'

const doc = documents[0]
test('切分保留来源和完整性，改写保留否定', () => {
  assert.equal(split(doc, 'section')[0].complete, true)
  assert.ok(split(doc, 'fixed').every((d) => !d.complete))
  assert.ok(split(doc, 'paragraph').every((d) => !d.complete && d.source === doc.id))
  assert.throws(() => split(doc, 'fixed', 0))
  assert.equal(expand('它没摔坏', '音箱S10'), '音箱S10没摔坏')
  assert.equal(expand('别换货', '音箱S10'), '别换货')
})

test('模型输出验证，漏引、错引、越权、重复、过期、截断和拒答分开', () => {
  assert.equal(render('0', [], 'A').state, 'refusal')
  for (const raw of ['', '[1]', '3', '1,1', '1，2', '0,1', '1abc'])
    assert.equal(render(raw, [doc], 'A').state, 'invalid')
  assert.equal(render('1', [doc], 'A', 'length').state, 'invalid')
  assert.equal(render('1', [doc], 'B').state, 'invalid')
  assert.equal(render('1', [doc], 'A').citations[0], doc)
  assert.throws(() => prompt('问题', [{ ...doc, deleted: true }], 'A'))
  for (const invalid of [
    { ...doc, version: 0 },
    { ...doc, deleted: true },
    { ...doc, until: '2026-10-10' },
    { ...doc, since: '2027-01-01' },
    { ...doc, text: '改写原文' },
  ])
    assert.equal(audit([invalid], [doc.id], [doc], [doc]).correct, 0)
  const assessment = audit([doc, documents[1]], [doc.id, documents[2].id], documents, documents)
  assert.equal(assessment.correct, 1)
  assert.equal(assessment.required, 3)
  assert.equal(audit([doc], [doc.id], [], documents).correct, 0)
  assert.equal(summarize([], 'automatic').passed, false)
  assert.equal(summarize([], 'automatic').citationAccuracy, null)
  assert.equal(classify('资料不足'), '拒答')
  assert.equal(classify('请提供发票'), '追问')
  assert.equal(classify('保证3天到账'), '疑似承诺')
})

test('未授权请求在读取存储或连接模型前结束', async () => {
  const db = connect(':memory:')
  db.close()
  const scope = { identity: 'A', requested: 'B' } as const
  await assert.rejects(retrieve(db, '问题', scope), /未授权/)
  const result = await evaluate(db, questions[0], scope)
  assert.equal(result.blocked, true)
  assert.deepEqual(result.groups, [])
  assert.ok(!('trace' in result))
})

test('SQLite 先查门店和有效期，重叠生效的版本停止作答', () => {
  const db = connect(':memory:')
  try {
    const vector = [1, ...Array(511).fill(0)]
    const row = { ...doc, vector }
    replaceIndex(db, [
      row,
      { ...row, id: 'hidden', shop: 'B' },
      { ...row, id: 'gone', deleted: true },
      { ...row, id: 'old', until: '2026-10-10' },
      { ...row, id: 'future', since: '2026-10-11' },
    ])
    assert.deepEqual(
      lookup(db, 'A', vector, 5).map((d) => d.id),
      [doc.id],
    )
    assert.deepEqual(
      lookup(db, 'B', vector, 5).map((d) => d.id),
      ['hidden'],
    )
    replaceIndex(db, [row, { ...row, version: 1 }])
    assert.throws(() => lookup(db, 'A', vector, 5), /版本冲突/)
  } finally {
    db.close()
  }
})

test('云端选修只允许预先指定的模拟原句', () => {
  assert.ok(minimize([doc])[0].content.includes(doc.body))
  assert.ok(!minimize([doc])[0].content.includes(doc.id))
  assert.throws(() => minimize([doc, documents[1]]))
  assert.throws(() => minimize([{ ...doc, body: '额外数据' }]))
  assert.throws(() => minimize([{ ...doc, shop: 'B' }]))
  assert.throws(() => minimize([]))
})

import { grammar } from './constrained.ts'
test('语法随本次输入范围变化，空材料只允许拒答', () => {
  assert.equal(grammar(0), 'root ::= "0"')
  assert.equal(grammar(1), 'root ::= "0" | "1"')
  assert.equal(grammar(3), 'root ::= "0" | [1-3] ("," [1-3])?')
  assert.throws(() => grammar(6))
})
