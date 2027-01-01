// 先看 requestBody 和 chat。流式读取、计时与异常分类在 stream.ts 中。
export type Size = 'small' | 'large'
export type Message = { role: 'system' | 'user' | 'assistant', content: string }
export type Usage = { prompt_tokens: number, completion_tokens: number }
export type Settings = {
  size?: Size
  temperature?: number
  maxTokens?: number
  signal?: AbortSignal
  timeoutMs?: number
  // 仅用于离线复现传输故障，默认调用 Node 原生 Fetch。
  transport?: typeof fetch
}
export type Endpoint = { url: string, model: string, key?: string }
export type Answer = {
  model: string
  text: string
  finish: string
  usage: Usage | null
  elapsedMs: number
  build?: string
}

// 即使误设置了云地址，本机课程也不发送请求。
export function localEndpoint(size: Size = 'small'): Endpoint {
  const { AI_BASE_URL, AI_MODEL, AI_LARGE_BASE_URL, AI_LARGE_MODEL, AI_API_KEY } = process.env
  const [base, model] = size === 'small'
    ? [AI_BASE_URL || 'http://127.0.0.1:18080/v1', AI_MODEL || 'desk-0.5b']
    : [AI_LARGE_BASE_URL || 'http://127.0.0.1:18081/v1', AI_LARGE_MODEL || 'desk-1.5b']
  const url = new URL(base)
  if (!['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname)
    || !['http:', 'https:'].includes(url.protocol)
    || url.username || url.password || url.search || url.hash) {
    throw Error('本机地址仅接受回环 HTTP(S) 地址，不含凭据、查询或片段。')
  }
  return { url: url.href.replace(/\/+$/, ''), model, key: AI_API_KEY }
}

export function requestBody(messages: Message[], model: string, options: Settings = {}) {
  if (!messages.length || !messages.at(-1)?.content.trim()) throw Error('请填写本轮问题。')
  const { temperature = 0, maxTokens = 96 } = options
  if (!(temperature >= 0 && temperature <= 2) || !Number.isSafeInteger(maxTokens) || maxTokens < 1) {
    throw Error('温度需在 0–2 之间，输出上限需为正整数。')
  }
  return { model, messages, temperature, max_tokens: maxTokens }
}

export function deadline(options: Settings) {
  const timer = AbortSignal.timeout(options.timeoutMs ?? 120_000)
  return options.signal ? AbortSignal.any([options.signal, timer]) : timer
}

export function failure(error: unknown, signal?: AbortSignal) {
  if (signal?.aborted) return signal.reason?.name === 'TimeoutError' ? 'timeout' : 'cancelled'
  if (error instanceof Error && error.name === 'APIConnectionTimeoutError') return 'timeout'
  if (error instanceof SyntaxError) return 'invalid'
  return 'unavailable'
}

export async function send(endpoint: Endpoint, url: string, body: unknown, signal: AbortSignal, transport = fetch) {
  const headers = new Headers({ 'Content-Type': 'application/json' })
  if (endpoint.key) headers.set('Authorization', 'Bearer ' + endpoint.key)
  const response = await transport(url, {
    method: body === undefined ? 'GET' : 'POST', headers, body: JSON.stringify(body),
    signal, redirect: 'error',
  })
  if (!response.ok) {
    await response.body?.cancel()
    throw Error('模型服务 HTTP ' + response.status)
  }
  return response
}

export function readUsage(value: unknown): Usage | null {
  if (value == null) return null
  const { prompt_tokens, completion_tokens } = value as Usage
  if (![prompt_tokens, completion_tokens].every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw new SyntaxError('无效 Token 计量')
  }
  return { prompt_tokens, completion_tokens }
}

export async function chat(messages: Message[], options: Settings = {}): Promise<Answer> {
  const endpoint = localEndpoint(options.size)
  const body = requestBody(messages, endpoint.model, options)
  const signal = deadline(options)
  const start = performance.now()
  const response = await send(endpoint, endpoint.url + '/chat/completions', body, signal, options.transport)
  const data = await response.json()
  const choice = data?.choices?.[0]
  if (data?.model !== endpoint.model || typeof choice?.message?.content !== 'string'
    || !choice.finish_reason || typeof choice.finish_reason !== 'string') {
    throw new SyntaxError('响应缺少正文或结束原因，或返回的模型别名与请求不同。')
  }
  return {
    model: data.model, text: choice.message.content, finish: choice.finish_reason,
    usage: readUsage(data.usage), elapsedMs: Math.round(performance.now() - start),
    build: data.system_fingerprint,
  }
}

async function llama(size: Size, path: string, body?: unknown) {
  const endpoint = localEndpoint(size)
  const url = endpoint.url.replace(/\/v1$/, '') + path
  const response = await send(endpoint, url, body, deadline({}))
  return response.json()
}

export async function describe(size: Size) {
  const data = await llama(size, '/props')
  const model = localEndpoint(size).model
  if (data.model_alias && data.model_alias !== model) throw Error('请检查模型别名与端口。')
  return {
    model, build: data.build_info, quantization: data.model_ftype,
    context: data.default_generation_settings?.n_ctx,
  }
}

// 用当前模型的聊天模板计算整份请求，包含角色和分隔符。用量仍以实际响应为准。
export async function countTokens(messages: Message[], size: Size = 'small'): Promise<number> {
  const { prompt } = await llama(size, '/apply-template', { messages })
  if (typeof prompt !== 'string') throw Error('需要 llama.cpp 的 /apply-template 接口。')
  const { tokens } = await llama(size, '/tokenize', {
    content: prompt, add_special: true, parse_special: true,
  })
  if (!Array.isArray(tokens)) throw Error('未取得分词结果。')
  return tokens.length
}
