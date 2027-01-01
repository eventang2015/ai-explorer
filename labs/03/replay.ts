import { mkdir } from 'node:fs/promises'
import { describe } from '../shared/model.ts'
import { save } from '../shared/report.ts'
import { account, other, History, type Scope } from './store.ts'
import { annotated } from './evidence.ts'
import { script } from './script.ts'
import { capacity, reserve, fit, measured, settings, summarize, verifyScope, type Strategy } from './context.ts'

async function turn(db: History, scope: Scope, n: number, strategy: Strategy) {
  const pref = db.preference(scope.user)
  const all = db.history(scope, n)
  const summary = strategy === 'summary' ? db.summary(scope) : null
  const candidates = all.filter(r => !summary?.source.includes(r.id))
  const plan = await fit(candidates, pref, summary, strategy !== 'full')
  verifyScope(scope, pref, plan.messages)
  const answer = plan.fits ? await measured(plan.messages, plan.tokens) : null
  const sent = answer ? plan.kept.map(r => r.id) : []
  const order = scope.user === 'A' ? 'AX1234' : 'AX9909'
  const visible = !!answer && plan.messages.some(m => m.content.includes(order))
  const found = answer?.text.includes(order) ?? false
  return {
    ...scope, turn: n, reserve, pref, summary, steps: plan.steps,
    action: !answer ? '超限未发送' : plan.steps.length > 1 ? '滑窗后发送' : summary ? '含摘要发送' : '原样发送',
    sent, omitted: all.filter(r => !sent.includes(r.id)).map(r => r.id),
    messages: answer ? plan.messages : [], inputTokens: answer?.usage?.prompt_tokens ?? null, answer,
    order: { visible, found, diagnosis: !answer ? '未发送' : !visible ? '未提供原编号'
      : found ? '输出含编号' : '输入有编号，输出未复述' },
    notification: answer?.text.match(/短信|邮件|站内信/g) ?? [],
  }
}

export async function replay(id: string, strategy: Strategy) {
  const service = await describe('small')
  if (service.context < capacity) throw Error('服务窗口小于 2048，请调整启动参数。')
  await mkdir('runs', { recursive: true })
  const file = 'runs/' + id + '-' + Date.now() + '.sqlite'
  const db = new History(file)
  const rows = []
  const interleaved = []
  const summaries = []
  try {
    db.confirm(other.user, '站内信', 0, true)
    for (const [index, [question, frozen]] of script.entries()) {
      const n = index + 1
      // 由用户确认的独立设置动作，不从聊天文本推断。
      if (n === 3) db.confirm(account.user, '短信', 0, true)
      if (n === 10) db.confirm(account.user, '邮件', 1, true)
      if (n === 16) db.confirm(account.user, null, 2, true)
      if ([4, 11, 18].includes(n)) {
        db.add(other, n, 'user', '请核对耳机 AX9909 的通知方式。')
        interleaved.push(await turn(db, other, n, strategy))
        db.add(other, n, 'assistant', '已记录耳机问题。')
      }
      db.add(account, n, 'user', annotated(n, question))
      // 固定分段重算，变更偏好后旧版本失效。每次从原始历史压缩，便于检查遗漏。
      if (strategy === 'summary' && [7, 12, 17].includes(n)) {
        summaries.push(await summarize(db, account, db.history(account, n - 2)))
      }
      const row = await turn(db, account, n, strategy)
      rows.push(row)
      db.add(account, n, 'assistant', frozen)
      console.log(n, row.action, row.inputTokens, row.order.diagnosis, '摘要', row.summary?.version ?? '无')
    }
    const next = { ...account, room: '新会话' }
    db.add(next, 1, 'user', '还有通知偏好吗？')
    const afterDeletion = await turn(db, next, 1, strategy)
    if (afterDeletion.order.visible || afterDeletion.pref.channel) throw Error('新会话带入旧信息。')
    const firstOverflow = rows.find(r => r.steps[0].tokens + reserve > capacity)?.turn ?? null
    const firstLoss = rows.find(r => r.turn > 2 && r.answer && !r.order.visible)?.turn ?? null
    const report = {
      service, strategy, file, capacity, settings, rows, summaries, interleaved, afterDeletion,
      firstOverflow, firstLoss, note: '原始问答按固定脚本回放，实测输出不写回脚本。编号命中只检查字面出现。',
    }
    console.log({ firstOverflow, firstLoss })
    await save(id, report)
    return report
  } finally {
    db.close()
  }
}
