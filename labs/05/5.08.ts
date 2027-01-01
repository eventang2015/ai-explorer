import { questions } from '../04/data.ts'
import { openIndex, save } from '../04/store.ts'
import { freeAnswer, maxTokens, retrieve } from './pipeline.ts'
export default async function run() {
  const db = openIndex()
  try {
    const question = questions[27]
    const trace = await retrieve(db, question.text)
    const rows = []
    // 给原文固定 110 个字符。装不下整条时丢弃，保留可追踪的出处。
    const budget = 110
    for (const k of [1, 3, 5]) {
      let remaining = budget
      const candidates = trace.context.slice(0, k)
      const input = candidates.filter((d) => {
        if (d.text.length > remaining) return false
        remaining -= d.text.length
        return true
      })
      const trimmed = candidates.filter((d) => !input.includes(d)).map((d) => d.id)
      const excess = input.filter((d) => !question.refs.includes(d.id)).map((d) => d.id)
      const absent = question.refs.filter((r) => !input.some((d) => d.id === r))
      const result = await freeAnswer(question.text, input, 'A')
      console.log({ k, trimmed, excess, absent, answer: result.answer.text })
      rows.push({ k, trimmed, excess, absent, input, ...result })
    }
    save('5.08', { trace, budget, maxTokens, question, rows })
  } finally {
    db.close()
  }
}
