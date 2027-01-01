import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { questions, retrieve } from '../src/lib/policy-demo.ts'
import { contrasts } from '../src/data/contrasts.ts'
import catalog from '../src/data/catalog.json' with { type: 'json' }
import { tag } from '../src/lib/links.ts'

test('README 中的实验、规模、源码路径和下载版本应与仓库一致', () => {
  const md = readFileSync('README.md', 'utf8')
  for (const [, link] of md.matchAll(/\]\(([^)]+)\)/g)) {
    if (!link.includes('://')) assert.ok(existsSync(link.split('#')[0]), link)
  }
  assert.ok(md.includes(questions[0].text))
  assert.ok(md.includes(retrieve(0, false, false).answer))
  assert.ok(md.includes('/releases/tag/' + tag))
  assert.ok(md.includes(contrasts.length + ' 组易混概念'))
  assert.ok(md.includes(catalog.length + ' 节'))
  for (const kind of ['网页', '本机', '选修'])
    assert.ok(md.includes(catalog.filter((r) => r.kind === kind).length + ' 项' + kind))
  for (const [, stage, n] of md.matchAll(/pnpm lab (\d)\.(\d{2})/g))
    assert.ok(existsSync('labs/0' + stage + '/' + stage + '.' + n + '.ts'))
})

test('换货制度只改变版本过滤时，选中结果从过期条款变为现行条款', () => {
  const old = retrieve(0, false, false)
  const valid = retrieve(0, true, false)
  assert.deepEqual(old.terms, valid.terms)
  assert.deepEqual(
    old.rows.map((r) => r.hits.length),
    [3, 2, 0],
  )
  assert.equal(old.source, 'S10-P@1')
  assert.equal(valid.source, 'S10-P@2')
  assert.match(valid.answer, /外箱面单/)
  assert.equal(retrieve(1, true, false).source, '')
  assert.equal(retrieve(1, true, true).source, 'S10-P@2')
})

test('补词只作用于第二个问题，退款渠道不能证明到账日期', () => {
  for (const active of [true, false]) {
    for (const i of [0, 2]) assert.deepEqual(retrieve(i, active, true), retrieve(i, active, false))
    for (const expand of [true, false]) {
      const answer = retrieve(2, active, expand)
      assert.equal(answer.source, 'S10-R@2')
      assert.match(answer.answer, /没有写到账日期/)
    }
  }
})
