import { replay } from './replay.ts'
import { noHistory } from './3.05.ts'

export default async function run() {
  const baseline = await noHistory()
  const { rows } = await replay('3.06', 'full')
  console.log('同一追问，只有本轮：', baseline.answer.text, '带历史：', rows[4].answer?.text)
}
