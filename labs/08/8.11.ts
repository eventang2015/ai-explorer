import { save } from '../shared/report.ts'
import { call } from './gateway.ts'
import type { Message } from '../shared/model.ts'

export default async function run() {
  const question = '音箱换货要在几天内，附什么材料？'
  const core = '音箱换货限签收后7天内，必须有收据。'
  const contexts = [
    '旧柜台在前厅。受理点咨询须排队。包装与说明书可以留存。' + core + '附件补发另需登记，夜间不安排检测。',
    core,
    '音箱换货限签收后7天内。',
  ]
  const rows = []
  for (const text of contexts) {
    const messages: Message[] = [
      { role: 'system', content: '仅从材料提取天数和凭证。缺失项写未知。只给短答。' },
      { role: 'user', content: text + '\n' + question },
    ]
    const result = await call('small', messages)
    const mentions = (s: string) => ({ deadline: /[7七]天/.test(s), receipt: s.includes('收据') })
    rows.push({ messages, result, present: mentions(text), mentioned: mentions(result.text) })
    console.log(result.text, result.usage, result.firstMs, result.elapsedMs)
  }
  await save('8.11', { question, rows, note: '本机实测，手工压缩。字面检查不处理否定，需要回看原文。' })
}
