import { save } from '../shared/report.ts'
import { memoryDemo } from './memory.ts'

export default async function run() {
  const { old, updated, note } = memoryDemo()
  console.log('旧摘要', old.summary, '更新后的有效偏好', updated.pref, updated.messages)
  await save('3.11', { old, updated, note })
}
