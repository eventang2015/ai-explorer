import { chat, type Message } from '../shared/model.ts'
import { save, sizes } from '../shared/report.ts'

export const messages: Message[] = [
  { role: 'system', content: '你是售后客服。指出用户的意图，订单号缺失时请追问。不得承诺执行。' },
  { role: 'user', content: '音箱摔坏了，想换货。' },
]

export default async function run() {
  const rows = []
  for (const size of sizes) {
    const answer = await chat(messages, { size })
    rows.push(answer)
    console.log(answer)
  }
  await save('2.05', { messages, rows })
}
