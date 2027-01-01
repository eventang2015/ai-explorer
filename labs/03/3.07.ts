import { save } from '../shared/report.ts'
import { capacity, reserve, fit, measured } from './context.ts'
import type { Entry } from './store.ts'

export default async function run() {
  const entries: Entry[] = [
    { id: 1, turn: 1, role: 'user', content: '音箱左侧有划痕，已经拍照。'.repeat(400) },
    { id: 2, turn: 1, role: 'assistant', content: '已记录说明。' },
    { id: 3, turn: 2, role: 'user', content: '我的订单号是 AX1234。' },
  ]
  const pref = { version: 0, channel: null }
  const full = await fit(entries, pref, null, false)
  if (full.tokens <= capacity || full.fits) throw Error('未触发超限，请增加重复次数。')
  const reduced = await fit(entries, pref, null, true)
  const answer = await measured(reduced.messages, reduced.tokens)
  console.log('原输入', full.tokens, '预留', reserve, '拒绝发送。仅发送本轮，预检与实收',
    reduced.tokens, answer.usage?.prompt_tokens)
  await save('3.07', { capacity, reserve, full, fullSent: false, reduced, answer,
    note: '仅向分词接口提交超长输入。模型只接收缩短后的请求，未测试服务端超限策略。' })
}
