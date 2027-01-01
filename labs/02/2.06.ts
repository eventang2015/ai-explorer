import { stream } from '../shared/stream.ts'
import { save } from '../shared/report.ts'
import { messages } from './2.05.ts'

export default async function run() {
  const parts: string[] = []
  const result = await stream(messages, { onText(part) {
    parts.push(part)
    process.stdout.write(part)
  } })
  console.log('\n', result)
  await save('2.06', { messages, parts, result })
  if (result.status !== 'complete' || parts.join('') !== result.text) throw Error('未收到完整回答。')
}
