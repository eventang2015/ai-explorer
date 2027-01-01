import { save } from '../shared/report.ts'
import { memoryDemo } from './memory.ts'

export default async function run() {
  const { withoutConfirmation, confirmed, note } = memoryDemo()
  console.log('确认前', withoutConfirmation.messages, '确认后新会话', confirmed.messages)
  await save('3.10', { withoutConfirmation, confirmed, note })
}
