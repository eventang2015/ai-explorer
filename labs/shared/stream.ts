import {
  deadline, failure, localEndpoint, readUsage, requestBody, send,
  type Endpoint, type Message, type Settings, type Usage,
} from './model.ts'

// SSE 先处理字节边界，再处理行和空行。一个事件可以有多个 data 字段。
export async function* events(reader: ReadableStreamDefaultReader<Uint8Array>) {
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let tail = ''
  let fields: string[] = []
  while (true) {
    const { done, value } = await reader.read()
    tail += decoder.decode(value, { stream: !done })
    // 若一个块正好以 CR 结束，等下一个块确认有没有 LF。
    const hold = !done && tail.endsWith('\r')
    const lines = (hold ? tail.slice(0, -1) : tail).split(/\r\n|\r|\n/)
    tail = (lines.pop() ?? '') + (hold ? '\r' : '')
    for (const line of lines) {
      if (line === '') {
        if (fields.length) yield fields.join('\n')
        fields = []
      } else if (line === 'data' || line.startsWith('data:')) {
        fields.push(line.slice(5).replace(/^ /, ''))
      }
    }
    if (done) return // 没有空行的尾部不能当成完整事件。
  }
}

export type Status = 'complete' | 'truncated' | 'cancelled' | 'timeout' | 'disconnected' | 'unavailable' | 'invalid'
type StreamSettings = Settings & { onText?: (part: string) => void }

export async function stream(messages: Message[], options: StreamSettings = {}) {
  return streamAt(localEndpoint(options.size), messages, options)
}

// 选修 2.15 在读者主动选择公开样本并单独确认后才会使用云端 Endpoint。
export async function streamAt(endpoint: Endpoint, messages: Message[], options: StreamSettings) {
  const body = { ...requestBody(messages, endpoint.model, options), stream: true, stream_options: { include_usage: true } }
  const signal = deadline(options)
  const start = performance.now()
  const elapsed = () => Math.round(performance.now() - start)
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
  let headersMs: number | null = null
  let firstMs: number | null = null
  let usage: Usage | null = null
  let finish: string | null = null
  let model: string | null = null
  let text = ''
  let done = false
  let released = false
  let status: Status = 'disconnected'
  try {
    const response = await send(endpoint, endpoint.url + '/chat/completions', body, signal, options.transport)
    headersMs = elapsed()
    if (!response.body) throw new SyntaxError('缺少正文流')
    reader = response.body.getReader()
    for await (const data of events(reader)) {
      signal.throwIfAborted()
      if (data === '[DONE]') {
        done = true
        if (finish === 'stop' && text.trim()) status = 'complete'
        else if (finish === 'length') status = 'truncated'
        else status = 'invalid'
        break
      }
      const event = JSON.parse(data)
      if (!Array.isArray(event?.choices) || event.error) throw new SyntaxError('异常事件')
      if (event.model) {
        if (model && model !== event.model) throw new SyntaxError('响应模型中途改变')
        model = event.model
      }
      if (event.usage) usage = readUsage(event.usage)
      const choice = event.choices[0]
      if (!choice) continue // 最后一个计量事件可能没有候选项。
      const part = choice.delta?.content
      if (part != null && typeof part !== 'string') throw new SyntaxError('内容类型错误')
      if (part) {
        if (finish) throw new SyntaxError('结束后仍有正文')
        if (firstMs == null && /\S/.test(part)) firstMs = elapsed()
        text += part
        options.onText?.(part)
        signal.throwIfAborted()
      }
      if (choice.finish_reason) finish = choice.finish_reason
    }
  } catch (error) {
    status = failure(error, signal)
    if (status === 'unavailable' && reader) status = 'disconnected'
  } finally {
    if (reader) {
      await reader.cancel().catch(() => {})
      reader.releaseLock()
      released = true
    }
  }
  return { model, text, status, usage, finish, done, released, headersMs, firstMs, elapsedMs: elapsed() }
}
