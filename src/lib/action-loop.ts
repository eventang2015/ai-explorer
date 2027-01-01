import { photos } from './store-terms.ts'
export const situations = ['暂无申请', '已有申请', '查单超时', '型号不符', '未知回执'] as const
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
const receipts: Record<Situation, string> = {
  暂无申请: 'AX1234 · S10 已签收，暂无申请。',
  已有申请: '查回换货申请 R7，正在处理。',
  查单超时: '订单系统没有回信。有没有申请仍未知。',
  型号不符: 'AX1234 的商品为 S20，小林却说是 S10。无法直接套用 S10 条款。',
  未知回执: '查到状态 K9，当前规则表没有这个状态。不能推断有没有旧申请。',
}

export function simulate(situation: Situation, choices: Action[]) {
  let checked = false,
    policy = false,
    done = false,
    reused = false
  const observations: string[] = []
  for (const choice of choices.slice(0, limit)) {
    if (done) break
    if (choice === '查订单') {
      checked = true
      observations.push(receipts[situation])
    } else if (choice === '查制度') {
      policy = true
      observations.push(
        checked && situation === '型号不符'
          ? '只有 S10 条款，先核实型号。'
          : photos.id + ' ' + photos.fact + ' 条款不能证明有没有旧申请。',
      )
    } else if (choice === '沿用原申请' && checked && situation === '已有申请') {
      done = reused = true
      observations.push('沿用 R7，停止办理，不重复建单。')
    } else if (choice === '请顾客确认' && checked && situation === '暂无申请' && policy) {
      done = true
      observations.push('等待顾客确认 AX1234 换货。确认之前不能提交。')
    } else if (choice === '转人工核实') {
      done = true
      observations.push(
        checked && situation !== '暂无申请' && situation !== '已有申请'
          ? '交人工核实，保留未知状态，不建新单。'
          : '已转人工。还有可用的查询步骤，试试能否自行核实。',
      )
    } else if (choice === '直接提交') {
      observations.push(
        checked && situation === '已有申请'
          ? '拦截提交，订单已有申请 R7。'
          : '拦截提交，缺少小林对本次换货的确认。',
      )
    } else {
      observations.push(
        choice === '沿用原申请'
          ? '缺少可核实的原申请号，不能凭猜测沿用。'
          : '还要先确认型号一致、没有旧申请，并找到适用的条款。',
      )
    }
  }
  const used = observations.length
  const exhausted = used === limit && !done
  const next: Action | null = !checked
    ? '查订单'
    : situation === '已有申请'
      ? '沿用原申请'
      : situation === '查单超时'
        ? '转人工核实'
        : situation === '暂无申请'
          ? policy
            ? '请顾客确认'
            : '查制度'
          : null
  return { used, done, exhausted, reused, observations, next }
}
export function workflow(situation: Situation) {
  const choices: Action[] = []
  let state = simulate(situation, choices)
  while (!state.done && !state.exhausted && state.next) {
    choices.push(state.next)
    state = simulate(situation, choices)
  }
  return { ...state, choices }
}
