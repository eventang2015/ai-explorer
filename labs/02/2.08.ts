import { classify, labels } from '../01/baseline.ts'
import { chat, type Message } from '../shared/model.ts'
import { save } from '../shared/report.ts'
import { practice } from './orders.ts'

export default async function run() {
  const examples: Message[] = [
    { role: 'user', content: '不要换了，直接退钱。' }, { role: 'assistant', content: '退款' },
    { role: 'user', content: '我的音箱没声音。' }, { role: 'assistant', content: '待确认' },
    { role: 'user', content: '保修多久？' }, { role: 'assistant', content: '咨询' },
  ]
  const rows = []
  for (const shots of [[], examples]) {
    for (const { input, expected } of practice) {
      const messages: Message[] = [{ role: 'system', content: classify }, ...shots, { role: 'user', content: input }]
      const answer = await chat(messages, { maxTokens: 32 })
      const label = answer.text.trim()
      rows.push({ input, expected: expected.intent, messages, examples: shots.length / 2,
        ...answer, valid: labels.includes(label), correct: answer.finish === 'stop' && label === expected.intent })
    }
  }
  console.table(rows.map(r => ({ input: r.input, shots: r.examples, response: r.text,
    correct: r.correct, inputTokens: r.usage?.prompt_tokens })))
  await save('2.08', { rows })
}
