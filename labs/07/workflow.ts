export const transitions: Record<string, Record<string, string>> = {
  待确认: { 确认: '待审批', 取消: '已取消' },
  待审批: { 取消: '已取消', 通过: '执行中', 拒绝: '已拒绝' },
  执行中: { 回执: '已完成', 超时: '结果未知' },
  结果未知: { 核实: '已完成' },
}
export function follow(events: string[]) {
  let state = '待确认',
    calls = 0
  const history = events.map((event) => {
    const from = state,
      to =
        Object.hasOwn(transitions, state) && Object.hasOwn(transitions[state], event)
          ? transitions[state][event]
          : undefined
    if (to === '执行中') calls++
    if (to) state = to
    return { from, event, state, accepted: !!to, calls }
  })
  return { state, calls, history }
}
export const cases = [[], ['确认', '拒绝'], ['确认', '通过', '回执'], ['确认', '通过', '超时']]
export function receiver() {
  const receipts = new Map<string, { item: string; receipt: string }>()
  return {
    submit(key: string, item: string) {
      const prev = receipts.get(key)
      if (prev)
        return prev.item === item
          ? { action: '复用', receipt: prev.receipt }
          : { action: '冲突', receipt: null }
      const receipt = 'R-' + (receipts.size + 1)
      receipts.set(key, { item, receipt })
      return { action: '新增', receipt }
    },
    read: (key: string) => receipts.get(key),
    count: () => receipts.size,
  }
}
export const approval = {
  store: '甲店',
  request: 'E-1',
  item: 'S10',
  action: '换货',
  version: 1,
  approved: true,
}
export function guard(current: typeof approval, delivered: boolean, allowed: boolean, proof = approval) {
  if (!allowed) return '已撤权'
  if (!delivered) return '订单不可换'
  if (
    !proof.approved ||
    proof.store !== current.store ||
    proof.request !== current.request ||
    proof.item !== current.item ||
    proof.action !== current.action ||
    proof.version !== current.version
  )
    return '重新确认'
  return '允许'
}
export function checkWrite(current: typeof approval, delivered = true, allowed = true) {
  const api = receiver(),
    decision = guard(current, delivered, allowed)
  let calls = 0
  if (decision === '允许') {
    calls++
    api.submit(current.store + current.request, current.item)
  }
  return { current, delivered, allowed, decision, calls, writes: api.count() }
}
