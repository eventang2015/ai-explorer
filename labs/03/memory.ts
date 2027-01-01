import { assemble, verifyScope } from './context.ts'
import { account, History, type Scope } from './store.ts'

export function readRequest(db: History, scope: Scope, n: number) {
  const pref = db.preference(scope.user)
  const summary = db.summary(scope)
  const stored = db.history(scope, n)
  const kept = stored.filter(row => !summary?.source.includes(row.id))
  const messages = assemble(kept, pref, summary)
  verifyScope(scope, pref, messages)
  return { scope, pref, summary, ids: kept.map(r => r.id), messages }
}

export function memoryDemo() {
  const db = new History()
  try {
    const { user } = account
    const next = { user, room: '询价' }
    const order = db.add(account, 1, 'user', '音箱 AX1234，请换货。')
    const reply = db.add(account, 1, 'assistant', '已记录。')
    db.add(next, 1, 'user', '我选择过通知方式吗？')
    db.confirm(user, '短信', 0, false)
    const withoutConfirmation = readRequest(db, next, 1)
    db.confirm(user, '短信', 0, true)
    db.add(account, 2, 'user', '确认以后用短信。', 'preference')
    db.add(account, 2, 'assistant', '通知已改为短信。', 'preference')
    db.add(account, 3, 'user', '刚才约定怎么通知？')
    // 这里用含旧偏好的固定摘要重放冲突，和 3.09 的真实模型摘要分开。
    db.remember(account, '订单 AX1234，请换货，使用短信。', [order, reply], 1)
    const confirmed = readRequest(db, next, 1)
    const old = readRequest(db, account, 3)
    db.confirm(user, '邮件', 1, true)
    const updated = readRequest(db, account, 3)
    db.remember(account, '订单 AX1234，请换货，使用邮件。', [order, reply], 2)
    const warm = readRequest(db, account, 3) // 加载缓存
    db.confirm(user, null, 2, true)
    const cacheAfterDelete = db.cache.size
    const deleted = readRequest(db, account, 3)
    const fresh = readRequest(db, { user, room: '询价' }, 1)
    return { withoutConfirmation, confirmed, old, updated, warm, cacheAfterDelete, deleted, fresh,
      note: 'SQLite 实际读写，摘要与会话为固定样本。删除指撤回可用偏好和相关摘要，历史审计记录仍保留且不参与组装。' }
  } finally {
    db.close()
  }
}
