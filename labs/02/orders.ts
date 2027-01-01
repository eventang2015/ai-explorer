import { labels } from '../01/baseline.ts'
import type { Message } from '../shared/model.ts'

export type Fields = { intent: '换货' | '退款' | '咨询' | '待确认', orderId: string | null }
type Spec = [string, Fields['intent'], string | null]
const orders = (data: Spec[]) => data.map(([input, intent, orderId], index) => ({
  id: index + 1, input, expected: { intent, orderId },
}))

// 只用于调试 Prompt，和批量评分题分开。
export const practice = orders([
  ['AX9030 的音箱不换了，给我退钱。', '退款', 'AX9030'],
  ['音箱的电源灯怎么关？', '咨询', null],
  ['我的订单号是 AX8064。', '待确认', 'AX8064'],
  ['不要退款，换个新的吧。', '换货', null],
  ['换也行退也行，我再想想。', '待确认', null],
  ['把 AX8976 换掉，外壳裂了。', '换货', 'AX8976'],
])

export const cases = orders([
  ['音箱摔坏了，想换货。', '换货', null],
  ['订单 AX1234，右声道坏了，给我换一个。', '换货', 'AX1234'],
  ['AX0007 我要退款。', '退款', 'AX0007'],
  ['AX2331 的音箱怎样连接手机？', '咨询', 'AX2331'],
  ['AX0052 附件坏了，请换货。', '换货', 'AX0052'],
  ['订单号 AX3841。', '待确认', 'AX3841'],
  ['音箱摔坏了。', '待确认', null],
  ['请退钱，找不到订单了。', '退款', null],
  ['运费由谁承担？', '咨询', null],
  ['别给我换了，我只要退款。', '退款', null],
  ['不要退款，订单 AX0921 请换新。', '换货', 'AX0921'],
  ['AX6205 不需要换货了，改成退款。', '退款', 'AX6205'],
  ['不退款，也不换货。', '待确认', null],
  ['AX2322 怎么保养？先不要换。', '咨询', 'AX2322'],
  ['订单 AX442，给我换一台。', '换货', null],
  ['音箱 AX12345 要退钱。', '退款', null],
  ['订单 AXX0001，能换货吗？', '咨询', null],
  ['订单 AX20O1，申请换货。', '换货', null],
  ['AX 2034，申请退款。', '退款', null],
  ['物流号 LY2178，请给我换货。', '换货', null],
  ['AX3456，换货还是退款，没想好。', '待确认', 'AX3456'],
  ['我要退款，也要换货。', '待确认', null],
  ['AX3761 和 AX3861 都想退款。', '退款', null],
  ['AX4005 和 AX4006，哪单还在保？', '咨询', null],
  ['AX4400 想换货，也请说说流程。', '换货', 'AX4400'],
  ['已经换过了，现在 AX2380 想退钱。', '退款', 'AX2380'],
  ['订单 AX1619，订单 AX1619，申请换货。', '换货', 'AX1619'],
  ['请问退款要多久？', '咨询', null],
  ['AX0892 退款怎么申请？先问问。', '咨询', 'AX0892'],
  ['只有照片，下一步怎么处理？', '咨询', null],
])

export const prompts = [
  '请提取工单的诉求和订单号。',
  '诉求只选换货、退款、咨询、待确认。只询问方法算咨询。未表达或互相冲突算待确认。有明确办理要求则优先该要求。',
  '示例：「AX7624 别退钱，给我换」→ 换货，AX7624。「运费多少」→ 咨询，null。「音箱坏了」→ 待确认，null。',
  '只返回 JSON 对象，键名为 intent 和 orderId。不要代码框。例如 {"intent":"换货","orderId":"AX7624"}。',
  '订单号须为独立的大写 AX 和紧跟的 4 位数字。缺失、错误或多个不同号码时 orderId 填 null。不可沿用示例号码。',
]
export const instruction = prompts.join('\n')
export function extractMessages(input: string, task = instruction): Message[] {
  return [{ role: 'system', content: task }, { role: 'user', content: input }]
}

export function inspect(raw: string, input: string) {
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    return { parsed: false, fields: null, issue: 'JSON 语法错误，不能包含说明或代码框。' }
  }
  if (!data || Object.keys(data).sort().join(',') !== 'intent,orderId'
    || !labels.includes(data.intent) || !(data.orderId === null
      || (typeof data.orderId === 'string' && /^AX[0-9]{4}$/.test(data.orderId)))) {
    return { parsed: true, fields: null, issue: '仅保留合法 intent 和 orderId，缺号使用 null。' }
  }
  const fields: Fields = data
  const ids = [...new Set(input.match(/\bAX\d{4}\b/g))]
  const issue = fields.orderId !== (ids.length === 1 ? ids[0] : null)
    ? '请逐字核对原文，只有一个不同的合法编号才能填写。' : null
  return { parsed: true, fields, issue }
}

// 程序在此只提出下一步建议。即使字段与原文吻合，意图仍可能错。
export function route(result: ReturnType<typeof inspect>) {
  if (result.issue || !result.fields) return '拦截并转人工'
  if (result.fields.intent === '待确认') return '先澄清诉求'
  if (result.fields.intent === '咨询') return '转咨询'
  if (!result.fields.orderId) return '请提供订单号'
  return '待人工确认意图、权限和订单状态'
}

export function unbox(raw: string) {
  // 只去掉成对的外层 Markdown 围栏。不得猜测字段或拼接半个对象。
  return raw.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1')
}
