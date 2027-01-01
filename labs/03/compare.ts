import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { DatabaseSync } from 'node:sqlite'
import { save } from '../shared/report.ts'
import type { replay } from './replay.ts'
import { capacity, reserve } from './context.ts'
import { script } from './script.ts'
import { annotated } from './evidence.ts'
import type { Entry } from './store.ts'

type Replay = Awaited<ReturnType<typeof replay>>
const ids = ['3.06', '3.08', '3.09']

async function loadReplay(id: string) {
  const report: Replay = JSON.parse(await readFile('runs/' + id + '.json', 'utf8'))
  assert.match(report.file, /^runs\/3\.0[689]-\d+\.sqlite$/)
  assert.ok(report.file.startsWith('runs/' + id + '-'))
  const db = new DatabaseSync(report.file, { readOnly: true })
  try {
    const history = db.prepare(`
      SELECT id, turn, role, content FROM messages WHERE owner='A' AND room='维修' ORDER BY id
    `).all() as Entry[]
    const expected = script.flatMap(([q, a], i) => [annotated(i + 1, q), a])
    assert.deepEqual(history.map(r => r.content), expected, '源问答不同，请重新运行三组实验。')
    return { report, history }
  } finally {
    db.close()
  }
}

export async function compare() {
  const runs = await Promise.all(ids.map(loadReplay))
  const { service, settings } = runs[0].report
  const table = []
  for (const [i, { report, history }] of runs.entries()) {
    assert.equal(report.strategy, ['full', 'window', 'summary'][i])
    assert.deepEqual(report.service, service, '模型或服务版本不同。')
    assert.deepEqual(report.settings, settings)
    assert.equal(report.capacity, capacity)
    assert.equal(report.rows.length, 20)
    for (const [index, row] of report.rows.entries()) {
      const { turn, pref, messages, sent, omitted, summary, answer } = row
      assert.equal(turn, index + 1)
      assert.equal(pref.channel, turn < 3 || turn >= 16 ? null : turn < 10 ? '短信' : '邮件')
      assert.equal(row.reserve, reserve)
      const available = history.slice(0, 2 * turn - 1)
      assert.deepEqual([...sent, ...omitted].sort((a, b) => a - b), available.map(r => r.id))
      assert.deepEqual(messages.slice(1).map(r => r.content),
        available.filter(r => sent.includes(r.id)).map(r => r.content))
      if (answer) {
        assert.equal(row.inputTokens, row.steps.at(-1)?.tokens)
        assert.ok(row.inputTokens! + reserve <= capacity)
        assert.equal(messages.at(-1)?.content, annotated(turn, script[index][0]))
      } else {
        assert.equal(row.inputTokens, null)
        assert.equal(row.action, '超限未发送')
        assert.ok(row.steps.at(-1)!.tokens + reserve > capacity)
      }
      table.push({
        turn, strategy: report.strategy, action: row.action, sent, omitted,
        summary: summary?.version ?? null, source: summary?.source ?? [],
        pref: pref.channel, preferenceVersion: pref.version, tokens: row.inputTokens,
        planned: row.steps[0].tokens, reserve, order: row.order, notification: row.notification,
        outdatedNotification: row.notification.some(channel => channel !== pref.channel),
        generated: answer?.text ?? null,
      })
    }
  }
  table.sort((a, b) => a.turn - b.turn)
  console.table(table.map(({ turn, strategy, action, summary, pref, tokens, order }) => ({
    turn, strategy, action, summary, pref, tokens, order: order.diagnosis,
  })))
  await save('3-compare', { service, settings, capacity, ids, table,
    note: '订单号与通知方式只按字面标记检查。若答案含否定或更正，请读取 generated 人工核对。' })
}

if (import.meta.main) await compare()
