import OpenAI from 'openai'
import {
  chat, deadline, failure, localEndpoint, readUsage, requestBody, type Answer, type Message, type Settings,
} from '../shared/model.ts'
import { save, sizes } from '../shared/report.ts'
import { messages } from './2.05.ts'

// 相同的消息和参数。关闭 SDK 自带重试，便于观察一次失败。
export async function sdkChat(input: Message[], settings: Settings = {}): Promise<Answer> {
  const endpoint = localEndpoint(settings.size)
  const client = new OpenAI({
    baseURL: endpoint.url, apiKey: endpoint.key || 'local-demo', maxRetries: 0,
    fetch: settings.transport ?? fetch, fetchOptions: { redirect: 'error' },
  })
  const start = performance.now()
  const body = requestBody(input, endpoint.model, settings)
  const result = await client.chat.completions.create(body, { signal: settings.signal })
  const choice = result.choices[0]
  if (result.model !== endpoint.model || typeof choice?.message.content !== 'string' || !choice.finish_reason) {
    throw new SyntaxError('响应字段无效')
  }
  return { model: result.model, text: choice.message.content, finish: choice.finish_reason,
    usage: readUsage(result.usage), elapsedMs: Math.round(performance.now() - start) }
}

export default async function run() {
  const rows = []
  for (const size of sizes) {
    for (const [client, invoke] of Object.entries({ native: chat, sdk: sdkChat })) {
      const response = await invoke(messages, { size, signal: deadline({}) })
      rows.push({ client, size, test: '本机实测', ...response })
      const scenarios: [string, Settings][] = [
        ['发起前取消', { signal: AbortSignal.abort() }],
        ['模拟 HTTP 503', { transport: async () => new Response(null, { status: 503 }) }],
      ]
      for (const [test, settings] of scenarios) {
        try {
          await invoke(messages, { size, ...settings })
          throw Error('异常用例意外成功')
        } catch (error) {
          if (error instanceof Error && error.message === '异常用例意外成功') throw error
          rows.push({ client, size, test, status: failure(error, settings.signal) })
        }
      }
    }
  }
  console.table(rows)
  await save('2.14', { messages, rows })
}
