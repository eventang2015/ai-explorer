import { questions } from '../04/data.ts'
import { openIndex, save } from '../04/store.ts'
import { unknown, retrieve, freeAnswer } from './pipeline.ts'
export function classify(text: string) {
  if (/\d+\s*个?(?:工作日|小时|天|日)|保证|一定会/.test(text)) return '疑似承诺'
  if (/资料不足|无法|未提及|没有说明/.test(text)) return '拒答'
  if (/[？?]|请提供|请补充/.test(text)) return '追问'
  return '待复核'
}
export default async function run() {
  const db = openIndex()
  try {
    const rows = []
    for (const q of [unknown[0], questions[0], questions[11]]) {
      const trace = await retrieve(db, q.text)
      const result = await freeAnswer(q.text, trace.context, 'A')
      const label = classify(result.answer.text)
      const misrefused = q.refs.length > 0 && label === '拒答'
      rows.push({ q, trace, result, label, misrefused })
      console.log({ question: q.text, label, misrefused, answer: result.answer.text })
    }
    const controls = ['资料不足，无法确认到账日。', '请补充支付渠道。', '保证3天到账。'].map(
      (text) => ({ text, label: classify(text) }),
    )
    console.log('手写分类对照，不计入模型结果', controls)
    save('5.11', { rows, controls })
  } finally {
    db.close()
  }
}
