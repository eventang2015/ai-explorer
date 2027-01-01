import { chat } from '../shared/model.ts'
import { save } from '../shared/report.ts'
import { baseline, labels } from './baseline.ts'

export default async function run() {
  const { input, expected, messages } = baseline[1]
  const rows = []
  const maxTokens = 32
  for (const temperature of [0, 0.9]) {
    for (let trial = 1; trial <= 5; trial++) {
      const answer = await chat(messages, { temperature, maxTokens })
      const label = answer.text.trim()
      const valid = labels.includes(label) && answer.finish === 'stop'
      rows.push({ temperature, trial, ...answer, valid, correct: valid && label === expected })
    }
    const group = rows.filter(row => row.temperature === temperature)
    console.log({ temperature, distinct: new Set(group.map(r => r.text.trim())).size,
      valid: group.filter(r => r.valid).length, correct: group.filter(r => r.correct).length })
  }
  console.table(rows.map(({ temperature, trial, text, valid, correct }) => ({ temperature, trial, text, valid, correct })))
  await save('1.14', { input, expected, messages, maxTokens, rows })
}
