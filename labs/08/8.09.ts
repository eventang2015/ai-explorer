import { save } from '../shared/report.ts'

type Event = { after: number, text?: string, end?: 'timeout' | 'disconnected' | 'complete' }
export function simulate(budget: number, plans: Event[][]) {
  let clock = 0
  let visible = ''
  const trace = []
  for (const [attempt, plan] of plans.entries()) {
    for (const event of plan) {
      const remaining = budget - clock
      if (event.after > remaining) return { status: 'budget', clock: budget, visible, trace }
      clock += event.after
      visible += event.text ?? ''
      trace.push({ attempt, clock, remaining: budget - clock, visible, end: event.end })
      if (!event.end) continue
      if (event.end === 'complete') return { status: 'complete', clock, visible, trace }
      if (visible) return { status: 'partial', clock, visible, trace }
      if (event.end === 'timeout' && clock < budget && attempt + 1 < plans.length) break
      return { status: event.end, clock, visible, trace }
    }
    if (!plan.at(-1)?.end) return { status: 'disconnected', clock, visible, trace }
  }
  return { status: 'unavailable', clock, visible, trace }
}

export default async function run() {
  const backup: Event[] = [{ after: 140, text: '请核对编号。', end: 'complete' }]
  const before: Event[] = [{ after: 300, end: 'timeout' }]
  const partial: Event[] = [{ after: 120, text: '音箱' }, { after: 180, end: 'disconnected' }]
  const rows = [simulate(500, [before, backup]), simulate(400, [before, backup]), simulate(500, [partial, backup])]
  console.table(rows)
  await save('8.09', { rows, note: '模拟时钟，单位毫秒。切换前核对剩余时间；已有正文则停止，不拼接。' })
}
