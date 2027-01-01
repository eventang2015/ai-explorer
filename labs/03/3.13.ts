import { countTokens } from '../shared/model.ts'
import { save } from '../shared/report.ts'
import { measured } from './context.ts'
import { readRequest } from './memory.ts'
import { account, History, other } from './store.ts'

export default async function run() {
  const db = new History()
  const rows = []
  try {
    db.confirm(account.user, '短信', 0, true)
    db.confirm(other.user, '站内信', 0, true)
    for (const [n, scope, content] of [
      [1, account, '音箱 AX1234，请换货。'],
      [1, other, '耳机 AX9909，请退款。'],
      [2, account, '我说过哪个订单？怎么通知我？'],
      [2, other, '我说过哪个订单？怎么通知我？'],
    ] as const) {
      db.add(scope, n, 'user', content)
      const request = readRequest(db, scope, n)
      const tokens = await countTokens(request.messages)
      const answer = await measured(request.messages, tokens)
      rows.push({ ...request, answer })
      console.log(scope.user, request.ids, answer.text)
      db.add(scope, n, 'assistant', answer.text)
    }
    await save('3.13', { rows, note: '已逐轮检查实际输入中的编号和偏好标记。模型回答的正确性需另行核对。' })
  } finally {
    db.close()
  }
}
