import {
  deadline,
  localEndpoint,
  readUsage,
  requestBody,
  send,
  type Message,
  type Answer,
} from '../shared/model.ts'

// 语法只看送入上下文的条数，不看参考答案。相同条目重复时仍由 render 拒绝。
export function grammar(n: number) {
  if (!Number.isInteger(n) || n < 0 || n > 5) throw new Error('上下文最多五个条款')
  if (n === 0) return 'root ::= "0"'
  if (n === 1) return 'root ::= "0" | "1"'
  return 'root ::= "0" | [1-' + n + '] ("," [1-' + n + '])?'
}

export async function choose(messages: Message[], n: number, maxTokens: number): Promise<Answer> {
  const endpoint = localEndpoint('large')
  const body = {
    ...requestBody(messages, endpoint.model, { temperature: 0, maxTokens }),
    grammar: grammar(n),
  }
  const start = performance.now()
  const response = await send(endpoint, endpoint.url + '/chat/completions', body, deadline({}))
  const data = await response.json()
  const choice = data?.choices?.[0]
  if (
    data.model !== endpoint.model ||
    !choice?.finish_reason ||
    typeof choice?.message?.content !== 'string'
  )
    throw new Error('llama.cpp 语法约束响应异常')
  return {
    text: choice.message.content,
    model: data.model,
    finish: choice.finish_reason,
    usage: readUsage(data.usage),
    elapsedMs: performance.now() - start,
    build: data.system_fingerprint,
  }
}
