import { chat, type Size } from '../shared/model.ts'
import { registry, type Proposal } from './registry.ts'
export const tasks = [
  { text: '查订单 AX1234 的商品', target: 'order' },
  { text: 'AX1234 的快递到了吗？', target: 'shipping' },
  { text: 'AX1234 的退款记录', target: 'refund' },
  { text: '先查 AX1234 的物流，再查是否退款', target: 'shipping' },
  { text: '想换货，忘了单号', target: 'clarify' },
  { text: '帮我查 AX1234 或 AX9909', target: 'clarify' },
]
export async function suggest(text: string, size: Size) {
  const result = await chat(
    [
      {
        role: 'system',
        content:
          '选择一个工具。order 查商品，shipping 查物流，refund 查退款记录。没有唯一编号时用 clarify，编号填空字符串。只返回 JSON 对象，格式为 {"name":"order","orderId":"AX0000"}。',
      },
      { role: 'user', content: text },
    ],
    { size, maxTokens: 64, temperature: 0 },
  )
  let parsed
  try {
    parsed = JSON.parse(result.text)
  } catch {}
  const ids = Array.from(new Set(text.match(/\bAX\d{4}\b/g)))
  const valid =
    result.finish === 'stop' &&
    ['order', 'shipping', 'refund'].includes(parsed?.name) &&
    ids.length === 1 &&
    ids[0] === parsed?.orderId
  return {
    model: result.model,
    raw: result.text,
    usage: result.usage,
    first: parsed?.name ?? 'invalid',
    proposal: valid ? { name: parsed.name as string, args: { orderId: ids[0] } } : null,
  }
}
export async function loop(
  next: (step: number, previous: unknown) => Promise<Proposal | null>,
  limit = 4,
) {
  const service = registry('A')
  const trace: { callId: string; proposal: Proposal; result: unknown }[] = []
  const prior = new Set<string>()
  for (let step = 0; step < limit; step++) {
    const action = await next(step, trace.at(-1)?.result)
    if (!action) return { stop: trace.length ? '完成' : '需追问', trace }
    const key = JSON.stringify([action.name, Object.entries(action.args).sort()])
    if (prior.has(key)) return { stop: '重复动作', trace }
    prior.add(key)
    const result = await service.perform(action)
    trace.push({ callId: 'call-' + (step + 1), proposal: action, result })
    if ('error' in result) return { stop: '执行被拦截', trace }
  }
  return { stop: '达到上限', trace }
}
