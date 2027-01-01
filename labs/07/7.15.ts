import { approval, guard, receiver } from './workflow.ts'
import { save } from '../shared/report.ts'
export default async function run() {
  const api = receiver()
  const collector = () => ({ ...approval, source: 'rule-v1', delivered: true })
  function executor(packet: ReturnType<typeof collector>) {
    const decision = guard(packet, packet.delivered, true)
    return {
      packet,
      decision,
      result: decision === '允许' ? api.submit(packet.store + '/' + packet.request, packet.item) : null,
      writes: api.count(),
    }
  }
  const packet = collector()
  const rows = [
    executor(packet),
    executor(structuredClone(packet)),
    executor({ ...packet, item: 'S11' }),
  ]
  console.table(rows)
  await save('7.15', { mode: '双角色确定性回放', approval, rows })
}
