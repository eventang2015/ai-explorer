import { save, sizes } from '../shared/report.ts'
import { stream } from '../shared/stream.ts'
import { call, limits } from './gateway.ts'
import { messages } from '../02/2.05.ts'

export default async function run() {
  const rows = []
  for (const size of sizes) {
    const normal = await call(size, messages)
    const cancelled = await call(size, messages, AbortSignal.abort())
    const unavailable = await stream(messages, {
      size, ...limits, transport: async () => new Response(null, { status: 503 }),
    })
    rows.push({ size, normal, cancelled, unavailable })
    console.log(size, normal.model, normal.status, normal.usage, cancelled.status, unavailable.status)
  }
  await save('8.06', { messages, limits, rows, note: '正常调用为本机实测。取消发生在发起前，503 由模拟 Fetch 注入。' })
}
