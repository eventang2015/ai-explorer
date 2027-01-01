import assert from 'node:assert/strict'
import { test } from 'node:test'
import catalog from '../src/data/catalog.json' with { type: 'json' }
import {
  assemble,
  full,
  minimal,
  initial,
  pieces,
  samples,
  type Case,
  type Piece,
} from '../src/lib/assembly.ts'
import { quick } from '../src/data/quick.ts'
import { words, word, featured, relations, categories } from '../src/data/guide.ts'
import { deep } from '../src/data/deep.ts'
import { contrasts } from '../src/data/contrasts.ts'
test('入门、百科、辨析与关系均指向真实的词条和课程', () => {
  assert.equal(categories.length, 8)
  assert.equal(new Set(words.map((w) => w.group)).size, 8)
  assert.equal(new Set(words.map((w) => w.id)).size, 100)
  assert.equal(new Set(words.map((w) => w.ask)).size, 100)
  assert.equal(quick.length, 6)
  for (const w of words) {
    assert.match(w.id, /^[a-z0-9-]+$/)
    assert.ok(
      catalog.some((c) => c.id === w.lesson),
      w.id,
    )
    assert.ok(
      categories[w.group] &&
        w.name &&
        w.en &&
        w.brief &&
        w.problem &&
        w.limit &&
        w.ask &&
        w.right &&
        w.wrong,
    )
    assert.ok(w.steps.length >= 3 && w.steps.every(Boolean), w.id)
    assert.notEqual(w.right, w.wrong)
    assert.ok(w.refs.length >= 2 && !w.refs.includes(w.id))
    w.refs.forEach(word)
  }
  for (const q of quick) {
    assert.ok(q.parts.length >= 2 && q.yes !== q.no)
    q.tags.forEach(word)
  }
  assert.ok(contrasts.length >= 18)
  for (const [, refs] of contrasts) refs.forEach(word)
  for (const id of featured) assert.ok(deep[id], id)
  for (const [a, b, k, detail] of relations) {
    assert.ok(word(a) && word(b) && a !== b && detail)
    assert.ok(['组成', '调用', '替代'].includes(k))
  }
})
test('用本地函数或 MCP 都可查单，单开 MCP 不产生工具，固定流程也能检索生成', () => {
  const o = { ...initial, task: 'order' as const }
  const direct = assemble({ ...minimal, tool: true }, o)
  const protocol = assemble({ ...minimal, tool: true, mcp: true }, o)
  assert.equal(direct.reads, 1)
  assert.equal(direct.result, protocol.result)
  assert.ok(
    !direct.steps.some((s) => s.part === 'mcp') && protocol.steps.some((s) => s.part === 'mcp'),
  )
  assert.equal(assemble({ ...minimal, mcp: true }, o).reads, 0)
  const photo = assemble({ ...minimal, rag: true }, { ...initial, task: 'photos' })
  assert.match(photo.result, /机身破损处和外箱面单/)
  assert.equal(photo.rounds, 0)
  assert.match(assemble(full, { ...initial, task: 'unknown' }).result, /未写到账日期/)
})
test('改手册不增加权限，撤权、缺确认、已有申请、预算耗尽均阻止模拟写入', () => {
  const ok = { ...initial, confirmed: true }
  assert.equal(assemble(full, ok).writes, 1)
  assert.equal(assemble({ ...full, skill: false }, ok).writes, 1)
  assert.equal(assemble(full, initial).writes, 0)
  assert.equal(assemble(full, { ...ok, allowed: false }).reads, 0)
  assert.equal(assemble(full, { ...ok, task: 'repeat' }).writes, 0)
  assert.equal(assemble(full, { ...ok, budget: 2 }).writes, 0)
  assert.equal(assemble({ ...full, memory: false }, { ...ok, task: 'missing' }).reads, 0)
  assert.equal(assemble(full, { ...ok, task: 'missing' }).reads, 1)
})
test('穷举组件和六种任务，更新条件不能绕过写入关卡', () => {
  const keys = Object.keys(pieces) as Piece[]
  for (let bits = 0; bits < 2 ** keys.length; bits++) {
    const s = { ...minimal }
    keys.forEach((k, i) => (s[k] = Boolean(bits & (1 << i))))
    for (const task of Object.keys(samples) as Case[])
      for (const allowed of [true, false])
        for (const confirmed of [true, false]) {
          const r = assemble(s, { ...initial, task, allowed, confirmed })
          assert.ok(!r.reads || (allowed && s.tool))
          const eligible =
            task === 'submit' && allowed && confirmed && s.workflow && s.llm && s.rag && s.tool
          assert.equal(r.writes, Number(eligible))
          assert.ok(!r.rounds || (s.agent && s.llm && s.harness && r.rounds <= initial.budget))
        }
  }
})
