import { setTimeout as wait } from 'node:timers/promises'
import { save } from '../shared/report.ts'
import { stream } from '../shared/stream.ts'
import { messages } from './2.05.ts'

export const prefix = 'data: {"choices":[{"delta":{"content":"请提供"}}]}\n\n'
export const ending = 'data: {"choices":[{"delta":{"content":"订单号"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n'

// 模拟传输层。每种故障各跑一个完整的客户端请求，彼此不复用正文缓冲。
export async function replayFailures() {
  const jobs: [string, typeof fetch][] = [
    ['超时', async (_url, init) => {
      await wait(1000, null, { signal: init?.signal ?? undefined })
      return new Response(prefix + ending)
    }],
    ['断流', async () => new Response(prefix)],
    ['服务不可用', async () => new Response(null, { status: 503 })],
    ['恢复后重发', async () => new Response(prefix + ending)],
  ]
  const rows = []
  for (const [name, transport] of jobs) {
    rows.push({ name, ...await stream(messages, { transport, timeoutMs: 50 }) })
  }
  return rows
}

export default async function run() {
  const rows = await replayFailures()
  console.table(rows)
  await save('2.13', { mode: '模拟 Fetch 故障，无真实模型调用', messages, rows })
}
