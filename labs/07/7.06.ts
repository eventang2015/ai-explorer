import {
  Annotation,
  StateGraph,
  START,
  END,
  interrupt,
  MemorySaver,
  Command,
} from '@langchain/langgraph'
import { strict as assert } from 'node:assert'
import { cases, follow } from './workflow.ts'
import { save } from '../shared/report.ts'
const state = Annotation.Root({
  state: Annotation<string>(),
  calls: Annotation<number>(),
  timeout: Annotation<boolean>(),
})
export default async function run() {
  const graph = new StateGraph(state)
    .addNode('confirm', () => ({ state: interrupt('确认换货？') === '确认' ? '待审批' : '已取消' }))
    .addNode('review', () => ({
      state: interrupt('同意为甲店 E-1 的 S10 换货？') === '通过' ? '执行中' : '已拒绝',
    }))
    .addNode('submit', (s) => ({ state: s.timeout ? '结果未知' : '已完成', calls: s.calls + 1 }))
    .addEdge(START, 'confirm')
    .addConditionalEdges('confirm', (s) => (s.state === '待审批' ? 'review' : END))
    .addConditionalEdges('review', (s) => (s.state === '执行中' ? 'submit' : END))
    .addEdge('submit', END)
    .compile({ checkpointer: new MemorySaver() })
  const rows = []
  for (const [i, events] of cases.entries()) {
    const config = { configurable: { thread_id: 'E-' + i } }
    let r = await graph.invoke({ state: '待确认', calls: 0, timeout: events.includes('超时') }, config)
    const pauses = [r.state]
    for (const event of events.slice(0, 2)) {
      r = await graph.invoke(new Command({ resume: event }), config)
      if (r.state === '待审批') pauses.push(r.state)
    }
    const manual = follow(events)
    assert.equal(r.state, manual.state)
    assert.equal(r.calls, manual.calls)
    rows.push({ events, pauses, manual: manual.state, state: r.state, calls: r.calls })
  }
  console.table(rows)
  await save('7.06', { rows })
}
