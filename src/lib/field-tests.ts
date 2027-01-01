import { messages } from './protocol-demo.ts'
import { photos, refund } from './store-terms.ts'

export const clean = messages.map((_, i) => i)
export const broken = {
  缺少回应: [0, 1, 2, 3, 5, 6],
  回应早到: [0, 1, 2, 3, 4, 6, 5],
  缺少就绪通知: [0, 1, 3, 4, 5, 6],
}
export function inspectMessages(line: number[]) {
  const i = clean.findIndex((expected, n) => line[n] !== expected)
  if (i === -1 && line.length === clean.length)
    return '已修复 · 七条消息按示例顺序到齐，订单回信对应请求 #3。'
  if (i < 0) return '多余消息，请移除。'
  const missing = !line.includes(i)
  const reasons = [
    '先协商版本。',
    '还未取得版本回复。',
    '初始化结束后要告诉服务端自己准备好了。',
    '还没有提出工具清单请求。',
    '本例只有拿到清单才知道查单参数。',
    '回执 #3 对应的调用还没发出。',
    '查单请求还没有收到回执。',
  ]
  return '第 ' + (i + 1) + ' 个位置' + (missing ? '缺少消息。' : '顺序不符。') + reasons[i]
}

export function proposals(info: string) {
  const words = ['查询', '订单', '签收', '状态']
  const score = (text: string) => words.filter((w) => text.includes(w))
  const scores = [score('查询订单制度'), score(info)]
  const winner =
    scores[1].length === scores[0].length
      ? '并列，先澄清'
      : scores[1].length > scores[0].length
        ? '查订单'
        : '查制度'
  return { scores, winner }
}

type Handbook = { title: string; scope: string; text: string }
export const skillKey = 'ae-example-handbook-v1'
export const scopes = ['换货', '退款']
export const cases = [
  ['AX1234', '换货'],
  ['AX1235', '换货'],
  ['AX1236', '退款'],
  ['AX1237', '退款'],
]
export function decodeHandbook(raw: string | null): Handbook | null {
  try {
    const value = JSON.parse(raw ?? 'null')
    if (
      !value ||
      !scopes.includes(value.scope) ||
      typeof value.title !== 'string' ||
      typeof value.text !== 'string' ||
      !value.title.trim() ||
      value.title.length > 32 ||
      !value.text.trim() ||
      value.text.length > 360
    )
      return null
    return { title: value.title, scope: value.scope, text: value.text }
  } catch {
    return null
  }
}
export function applyBook(book: Handbook, idx: number) {
  const [order, scope] = cases[idx]
  if (scope !== book.scope) return '分类不符，跳过手册。'
  const rule = scope === '换货' ? photos : refund
  const fields: Record<string, string> = {
    '[单号]': order,
    '[条款]': rule.id,
    '[要求]': rule.fact,
    '[状态]': '等顾客确认，未提交。',
  }
  return book.text.replace(/\[(单号|条款|要求|状态)\]/g, (k) => fields[k])
}

export const safeguards = [
  '权限检查',
  '确认关卡',
  '保存请求号',
  '限制核对次数',
  '拦截换号提交',
  '记录运行日志',
] as const
export type Guard = (typeof safeguards)[number]
export const faults = [
  '顾客无权办理',
  '没有本人确认',
  '刚受理就掉线',
  '回查一直超时',
  '恢复时换号重试',
  '事后排查超时',
]
export function incident(which: Guard, active: boolean) {
  const logs: string[] = []
  const enabled = (name: Guard) => name !== which || active
  function record(message: string) {
    if (enabled('记录运行日志')) logs.push(message)
  }
  let count = 0,
    lookups = 0
  const end = (message: string) => ({ count, lookups, message, logs })
  if (which === '权限检查' && enabled('权限检查')) {
    record('权限不足')
    return end('提交前拒绝。')
  }
  if (which === '确认关卡' && enabled('确认关卡')) {
    record('缺少确认')
    return end('停在确认前。')
  }
  const id = enabled('保存请求号') ? 'E1' : ''
  count++
  record('提交申请')
  if (which === '权限检查' || which === '确认关卡') return end('教学反例 · 错误提交了一次。')
  record('回信丢失')
  if (!id) return end('原编号丢失，无法核对。')
  if (which === '拦截换号提交') {
    if (!active) {
      count++
      record('另发 E2')
      return end('换号后又办了一张。')
    }
    record('拦住新号')
  }
  if (which === '限制核对次数') {
    const budget = active ? 2 : 5
    for (let i = 0; i < budget; i++) {
      lookups++
      record('核对超时')
    }
    return end(active ? '用完两次预算，转人工。' : '演示最多五次，仍未停止重试。')
  }
  lookups++
  record('按原号核对')
  return end('沿用 ' + id + ' 查回 R8。')
}
