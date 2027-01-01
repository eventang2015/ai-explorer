import { test } from 'node:test'
import assert from 'node:assert/strict'
import { concepts } from '../src/data/relations.ts'
import { primer } from '../src/data/primer.ts'
import { caseIds, traceCase, groups } from '../src/lib/clinic.ts'
import { markAnswer, outcome, revisit } from '../src/lib/mastery.ts'
import { findPassage } from '../src/lib/manual-index.ts'
import sample from '../src/data/primer-vectors.json' with { type: 'json' }

test('知识图各讲都有两条可走的关系，保留旧课号', () => {
  assert.equal(concepts.length, 24)
  assert.equal(primer.length, concepts.length)
  assert.equal(new Set(primer.map((p) => p.group)).size, 5)
  for (const [i, [title, desc, x, a, y, b]] of concepts.entries()) {
    assert.ok(title && desc && a && b && primer[x - 1] && primer[y - 1])
    assert.equal(new Set([i + 1, x, y]).size, 3)
  }
  assert.equal(primer[16].id, '0.04')
})
test('同一症状逐点重放，误修不改变结果，撤权或缺材料不得报成功', () => {
  assert.equal(new Set(caseIds).size, 15)
  for (const [i, g] of groups.entries()) {
    const seen = new Set()
    for (let n = 0; n < 5; n++) {
      const { rows, fault, reply } = traceCase(i, n)
      assert.equal(reply, g.problem)
      seen.add(fault)
      for (let j = 0; j < 5; j++) {
        assert.equal(
          rows[j].record,
          j < fault ? g.steps[j][1] : j === fault ? g.steps[j][2] : '这一步没有新的可用记录。',
        )
        const replay = traceCase(i, n, j)
        if (j !== fault) assert.equal(replay.reply, reply)
        else if (i === 2 && [1, 2].includes(j)) assert.match(replay.reply, /未办理|未建单/)
        else assert.equal(replay.reply, g.success)
      }
    }
    assert.equal(seen.size, 5)
  }
})
test('重试与提示跨次保留，旧版记录不冒充首次答对', () => {
  for (const k of ['solo', 'recap']) {
    assert.equal(outcome({ [k]: true }, k), '旧版通过')
    assert.equal(outcome(markAnswer({}, k, true, false), k), '首次答对')
    const r = markAnswer({}, k, false, false)
    assert.equal(outcome(markAnswer(r, k, true, false), k), '重试通过')
    assert.equal(
      outcome(markAnswer({ ...r, [k + 'Hint']: true }, k, true, false), k),
      '已借提示通过',
    )
  }
  assert.equal(revisit({ solo: false }), '#solo')
  assert.equal(revisit({ solo: true, soloFirst: false }), '#applied')
})
test('句中切断会漏面单，相邻段或改断点可恢复，退款日期仍未知', () => {
  assert.match(findPassage(1, 0, false).answer, /不完整/)
  for (const cut of [1, 2]) {
    assert.match(findPassage(cut, 0, cut === 1).answer, /面单/)
    assert.match(findPassage(cut, 1, false).answer, /时间未说明/)
  }
  const first = sample.results.map((r) => sample.docs[r.scores.indexOf(Math.max(...r.scores))])
  assert.match(first[0], /换货/)
  assert.match(first[3], /退款到账/)
})
