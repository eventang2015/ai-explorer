import { chat } from '../shared/model.ts'
import { save } from '../shared/report.ts'
import { extractMessages, inspect, prompts } from './orders.ts'

export default async function run() {
  const input = '我不想换音箱了，请退款。'
  const expected = { intent: '退款', orderId: null }
  const rows = []
  for (let version = 1; version <= prompts.length; version++) {
    const messages = extractMessages(input, prompts.slice(0, version).join('\n'))
    const answer = await chat(messages)
    const check = inspect(answer.text, input)
    rows.push({ version, messages, ...answer, check })
    console.log(version, answer.text, check)
  }
  await save('2.09', { input, expected, rows })
}
