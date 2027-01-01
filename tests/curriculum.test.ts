import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { workshops } from '../src/data/workshops.ts'
import { words } from '../src/data/guide.ts'
import catalog from '../src/data/catalog.json' with { type: 'json' }
import records from '../src/data/diagnosis.json' with { type: 'json' }
import { prepare, mentioned } from '../src/lib/preparation.ts'
import { problem } from '../src/lib/practice.ts'
import { documents } from '../labs/04/data.ts'
import { assemble, initial, full } from '../src/lib/assembly.ts'
import { retrieve } from '../src/lib/policy-demo.ts'
import { photos, refund } from '../src/lib/store-terms.ts'
import { heldOut } from '../labs/08/cases.ts'
import { prepare as context } from '../labs/08/gateway.ts'
const text = (file: string) => readFileSync(file, 'utf8')
test('170 课各有独立预测与迁移，先修、实验准备与课程编号一致', () => {
  const ids = new Set(catalog.map((r) => r.id))
  const stems = new Set<string>()
  const seen = new Set<string>()
  for (const file of ['early', 'middle', 'final']) {
    const pairs: Record<string, string[][]> = JSON.parse(
      text('src/data/practice/' + file + '.json'),
    )
    for (const [id, pair] of Object.entries(pairs)) {
      assert.ok(ids.has(id) && !seen.has(id), id)
      seen.add(id)
      assert.equal(pair.length, 2, id)
      for (const item of pair) {
        assert.equal(item.length, 4, id)
        assert.ok(
          item.every((s) => s.trim().length > 0),
          id,
        )
        const { q, options, correct } = problem(item)
        assert.equal(options[correct], item[1])
        assert.notEqual(options[0], options[1])
        assert.ok(!stems.has(q), q)
        stems.add(q)
      }
    }
  }
  assert.equal(stems.size, 340)
  for (const { id, kind } of catalog) {
    const lesson = text('src/content/lessons/' + id + '.mdx')
    for (const n of mentioned(lesson)) assert.ok(ids.has(n) && n < id, id + ' → ' + n)
    for (const n of prepare(id, kind).before)
      assert.ok(n < id && catalog.some((r) => r.id === n && r.kind !== '网页'), id + ' → ' + n)
  }
  assert.equal(prepare('3.08', '本机').mode, '需本地模型')
  assert.equal(prepare('3.10', '本机').mode, 'Node.js 即可')
  assert.equal(prepare('9.04', '本机').mode, '需本地模型')
  assert.deepEqual(prepare('6.14', '本机').before, ['4.09', '4.10'])
  for (const demo of workshops) {
    for (const id of demo.terms)
      assert.ok(
        words.some((w) => w.id === id),
        id,
      )
    for (const id of demo.lessons) assert.ok(ids.has(id), id)
  }
})
test('导读检索、组装与 A 店的 S10 退款和照片事实一致', () => {
  for (const clause of [photos, refund]) {
    const d = documents.find((r) => r.shop === 'A' && r.id + '@' + r.version === clause.id)
    assert.ok(d?.body.includes(clause.fact))
  }
  const answer = assemble(full, { ...initial, task: 'unknown' })
  assert.ok(answer.context.includes(refund.id + ' ' + refund.fact))
  assert.equal(retrieve(2, true, false).source, refund.id)
  assert.match(answer.result, /未写到账日期/)
  assert.match(documents.find((d) => d.id === 'S10-T')!.body, /7天.*换货/)
})
test('8.12 课堂节选与 20 个固定门店题逐一核对，来源列没有通过格式检查', () => {
  const cases = heldOut.filter((t) => t.group === '检索')
  assert.deepEqual(
    records.map((r) => r.id),
    cases.map((t) => t.id),
  )
  for (const [i, row] of records.entries()) {
    const item = cases[i]
    assert.equal(item.question, row.question)
    assert.equal(context(item).material, row.material)
    assert.equal(row.expected, item.expected.label + '|' + item.expected.source)
    for (const answer of [row.output, row.routed]) {
      assert.equal(answer.split('|')[0], item.expected.label)
      assert.doesNotMatch(answer, /^[^|\s]+\|[A-Z]+\d+$/)
    }
    assert.equal(row.verdict, '格式错误')
    assert.equal(row.routedVerdict, '格式错误')
  }
})
