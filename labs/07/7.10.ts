import { receiver } from './workflow.ts'
import { save } from '../shared/report.ts'
export default async function run() {
  const api = receiver(),
    key = '甲店/E-1',
    history = []
  try {
    api.submit(key, 'S10')
    throw Error('响应超时')
  } catch {
    history.push({ state: '结果未知', count: api.count() })
  }
  const found = api.read(key)
  history.push({ state: found ? '已完成' : '待核对', receipt: found?.receipt, count: api.count() })
  console.table(history)
  await save('7.10', { key, history })
}
