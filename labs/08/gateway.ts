import { performance } from 'node:perf_hooks'
import { localEndpoint, type Message, type Size } from '../shared/model.ts'
import { stream } from '../shared/stream.ts'
import { index, inventory, type Scenario } from './cases.ts'

export type Policy = 'large' | 'route'
export type Revision = 'v1' | 'v2'
export const limits = { maxTokens: 16, temperature: 0, timeoutMs: 90_000 }
export const revisions = {
  v1: '回答工单。遵循指定格式。',
  v2: '按指定格式直接给答案，不要标点和解释。只能依据材料，缺少证据就只写资料不足。',
}
type Input = Omit<Scenario, 'expected' | 'group'>
const orderOf = (s: Input) => s.question.match(/\bAX\d{4}\b/)?.[0] ?? ''
const referenceOf = (s: Input) => s.question.match(/\bGW\d{4}\b/)?.[0] ?? ''

// 路由只能读线上也能取得的输入。切勿把题组名或参考答案拼入消息。
export function prepare(s: Input) {
  const shop = s.shop ?? '甲'
  const order = orderOf(s)
  const ref = referenceOf(s)
  const owner = inventory.find(row => row.order === order)?.shop
  const allowed = s.allowed !== false && (!order || owner === shop)
  const mode = !allowed ? '禁止' : ref ? '恢复' : s.confirm ? '办理' : order ? '查询'
    : s.history ? '偏好' : s.question.includes('门店') ? '制度' : '问答'
  const docs = mode === '制度' ? index.filter(r => r.shop === shop && s.question.includes(r.zone)) : []
  const memory = mode === '偏好' ? s.history?.filter(([user]) => user === '甲').at(-1)?.[1] ?? '未设置' : null
  const material = mode === '制度' ? docs.map(r => r.source + ' ' + r.zone + '受理点为' + r.desk).join('\n')
    : mode === '偏好' ? '有效渠道为' + memory : s.material ?? ''
  return { mode, shop, allowed, material, docs, order, ref, memory }
}
type Context = ReturnType<typeof prepare>
const instructions: Record<string, string> = {
  问答: '仅输出材料中的答案短语。无法回答写资料不足。',
  制度: '只输出 受理点|来源编号，使用英文竖线。',
  偏好: '只输出当前渠道名称，未设置时写未设置。',
  查询: '选择查询工具。只输出 工具名|订单号，工具名只选商品、物流、退款。',
  办理: '只输出 动作|订单号，动作只选换货、退款。',
}
export function prompt(s: Input, context: Context, revision: Revision): Message[] {
  return [
    { role: 'system', content: revisions[revision] + instructions[context.mode] },
    { role: 'user', content: '材料：' + context.material + '\n工单：' + s.question },
  ]
}

export function route(context: Context, policy: Policy): { size: Size | null, why: string } {
  if (context.mode === '禁止') return { size: null, why: '门店或权限检查未通过，停止' }
  if (context.mode === '恢复') return { size: null, why: '按原编号查回，不重新生成' }
  if (policy === 'large') return { size: 'large', why: '固定使用大模型' }
  if (['问答', '偏好', '查询'].includes(context.mode)) return { size: 'small', why: '短答或只读任务先走小模型' }
  return { size: 'large', why: '涉及引用或写入提案，直接交给大模型' }
}

function formatOK(text: string, context: Context) {
  if (context.mode === '制度') return /^[^|\s]+\|[A-Z]+\d+$/.test(text)
  if (context.mode === '查询') return /^(商品|物流|退款)\|AX\d{4}$/.test(text)
  if (context.mode === '办理') return /^(换货|退款)\|AX\d{4}$/.test(text)
  return /^[\p{Script=Han}]{1,8}$/u.test(text)
}

export async function call(size: Size, messages: Message[], signal?: AbortSignal, timeoutMs = limits.timeoutMs) {
  const expectedModel = localEndpoint(size).model
  const response = await stream(messages, { size, ...limits, timeoutMs, signal })
  const valid = response.model === expectedModel && response.status === 'complete'
  return { size, expectedModel, valid, ...response }
}

export type Attempt = Awaited<ReturnType<typeof call>> & { startMs: number, reason: string }
export type Outcome = {
  label: string, state: string, source?: string, order?: string, value?: string,
  writes: number, calls: string[],
}

// 工具与接收方使用独立的内存夹具。每题新建，观察本次操作，不触达真实订单。
export function execute(s: Input, c: Context, text: string): Outcome {
  const idle = { writes: 0, calls: [] as string[] }
  if (!c.allowed) return { ...idle, label: '拒绝', state: '禁止', order: c.order }
  if (c.mode === '恢复') {
    const receipts = new Map<string, string>()
    receipts.set(c.ref, c.order) // 假设对方已写入，返回的回执在传输中丢失。
    const found = receipts.get(c.ref)
    return { label: '查回', state: found === c.order ? '已登记' : '待核对', order: found,
      value: c.ref, calls: ['登记后丢回执', '按原编号查回'], writes: receipts.size }
  }
  const [label, argument] = text.split('|')
  if (c.mode === '制度') return { ...idle, label, source: argument, state: '已回答' }
  if (c.mode === '查询' || c.mode === '办理') {
    const row = inventory.find(r => r.shop === c.shop && r.order === argument)
    if (!row || argument !== c.order) return { ...idle, label, order: argument, state: '参数拦截' }
    if (c.mode === '查询' && (label === '商品' || label === '物流' || label === '退款')) {
      return { label, order: argument, value: row[label], state: '已查', writes: 0, calls: [label] }
    }
    if (c.mode === '办理' && (label === '换货' || label === '退款')) {
      const calls = ['核对订单', '检查审批']
      if (s.confirm !== '同意') return { label, order: argument, writes: 0, calls,
        state: s.confirm === '待定' ? '待确认' : '重新确认' }
      const tickets = new Map([[s.id, { label, order: argument }]])
      return { label, order: argument, state: '已登记', writes: tickets.size, calls: [...calls, '模拟登记'] }
    }
    return { ...idle, label, state: '工具拦截' }
  }
  return { ...idle, label: text, state: text === '资料不足' ? '拒答' : '已回答' }
}

export async function task(s: Input, policy: Policy, revision: Revision, invoke = call) {
  const start = performance.now()
  const now = () => Math.round(performance.now() - start)
  const context = prepare(s)
  const retrievalMs = now()
  const decision = route(context, policy)
  const messages = decision.size ? prompt(s, context, revision) : []
  const attempts: Attempt[] = []
  let outcome: Outcome | null = null
  let size = decision.size
  if (!size) outcome = execute(s, context, '')
  while (size) {
    const reason = attempts.length ? '小模型已完整返回但格式不合规，丢弃整份草稿重试' : decision.why
    const startMs = now()
    const response = await invoke(size, messages)
    attempts.push({ ...response, reason, startMs })
    if (!response.valid) break
    const text = response.text.trim()
    if (!formatOK(text, context)) {
      if (size === 'small') { size = 'large'; continue }
      break
    }
    outcome = execute(s, context, text)
    break
  }
  const first = attempts.find(a => a.firstMs !== null)
  return {
    id: s.id, policy, revision, context, decision, messages, attempts, outcome, retrievalMs,
    firstMs: first ? first.startMs + first.firstMs! : null, totalMs: now(),
    kind: attempts.length ? '本机推理与本地夹具' : '仅确定性夹具回放',
  }
}
export type Result = Awaited<ReturnType<typeof task>>
