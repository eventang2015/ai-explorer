import { photos } from './store-terms.ts'

export const situations = ['暂无申请', '已有申请', '查单超时'] as const
export type Situation = (typeof situations)[number]
export const actions = [
  '查订单',
  '查制度',
  '沿用原申请',
  '请顾客确认',
  '转人工核实',
  '直接提交',
] as const
export type Action = (typeof actions)[number]
export const limit = 3

// A reader chooses the next action in Agent mode. The fixed workflow follows the same guarded executor.
export function simulate(situation: Situation, choices: Action[]) {
  let receipt: 'pending' | 'missing' | 'existing' | 'timeout' = 'pending'
  let policy = false,
    done = false,
    reused = false
  const observations: string[] = []
  for (const choice of choices.slice(0, limit)) {
    if (done) break
    if (choice === '查订单') {
      receipt =
        situation === '已有申请' ? 'existing' : situation === '暂无申请' ? 'missing' : 'timeout'
      observations.push(
        receipt === 'existing'
          ? '查回换货申请 R7，正在处理。'
          : receipt === 'missing'
            ? 'AX1234 已签收，暂无申请。'
            : '订单系统没有回信。有没有申请仍未知。',
      )
    } else if (choice === '查制度') {
      policy = true
      observations.push(photos.id + ' ' + photos.fact + ' 条款不能证明有没有旧申请。')
    } else if (choice === '沿用原申请' && receipt === 'existing') {
      done = true
      reused = true
      observations.push('沿用 R7，停止办理，不重复建单。')
    } else if (choice === '请顾客确认' && receipt === 'missing' && policy) {
      done = true
      observations.push('等待顾客确认 AX1234 换货。确认之前不能提交。')
    } else if (choice === '转人工核实') {
      done = true
      observations.push(
        receipt === 'timeout'
          ? '交人工核实，保留未知状态，不建新单。'
          : '已转人工。还有可用的查询步骤，试试能否自行核实。',
      )
    } else if (choice === '直接提交') {
      observations.push(
        receipt === 'existing'
          ? '拦截提交，订单已有申请 R7。'
          : '拦截提交，缺少小林对本次换货的确认。',
      )
    } else {
      observations.push(
        choice === '沿用原申请'
          ? '缺少可核实的原申请号，不能凭猜测沿用。'
          : '还要先确认没有旧申请，并找到适用的条款。',
      )
    }
  }
  const used = observations.length
  const exhausted = used === limit && !done
  const next: Action =
    receipt === 'pending'
      ? '查订单'
      : receipt === 'existing'
        ? '沿用原申请'
        : receipt === 'timeout'
          ? '转人工核实'
          : policy
            ? '请顾客确认'
            : '查制度'
  return { used, done, exhausted, reused, observations, next }
}
