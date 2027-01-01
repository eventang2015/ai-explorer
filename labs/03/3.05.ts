import { save } from '../shared/report.ts'
import { script } from './script.ts'
import { assemble, measured } from './context.ts'
import { countTokens } from '../shared/model.ts'

export async function noHistory() {
  const question = script[4][0]
  const messages = assemble([{ turn: 5, id: 9, role: 'user', content: question }], { version: 1, channel: '短信' })
  const answer = await measured(messages, await countTokens(messages))
  const record = { messages, answer, note: '与 3.06 第五轮相同的系统提示、已确认偏好和本轮问题，不包含历史消息。' }
  await save('3.05', record)
  return record
}

export default async function run() {
  console.log(await noHistory())
}
