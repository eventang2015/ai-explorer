import { selection } from '../02/2.15.ts'
import { chat, send, requestBody, readUsage, type Message } from '../shared/model.ts'
import { save } from '../shared/report.ts'
export default async function run() {
  const selected = selection(process.env)
  if (!selected) {
    console.log('选修未发送。公开样本与显式同意条件见 2.15。本实验只比较提案。')
    return
  }
  const messages: Message[] = [
    {
      role: 'system',
      content: '输出 JSON 提案，name 选 order、refund、clarify。orderId 缺失写 null，缺订单编号先追问。',
    },
    { role: 'user', content: selected.input },
  ]
  const local = await chat(messages)
  const endpoint = selected.endpoint
  const response = await send(
    endpoint,
    endpoint.url + '/chat/completions',
    requestBody(messages, endpoint.model),
    AbortSignal.timeout(30000),
  )
  const result = await response.json()
  const cloud = { text: result.choices[0].message.content, usage: readUsage(result.usage) }
  console.log({ local, cloud })
  await save('6.15', { messages, local, cloud })
}
