import { chat, type Message } from '../shared/model.ts'
import { save } from '../shared/report.ts'

export default async function run() {
  const rows = []
  const settings = { temperature: 0, maxTokens: 4 }
  for (const input of ['', '音箱摔坏了', 'The speaker broke', '1234567890']) {
    const messages: Message[] = [
      { role: 'system', content: '只回复 OK。' },
      { role: 'user', content: '样本「' + input + '」' },
    ]
    const answer = await chat(messages, settings)
    if (!answer.usage) throw Error('本实验需要 usage.prompt_tokens 计量。')
    rows.push({ input, codePoints: [...input].length, tokens: answer.usage.prompt_tokens, messages, ...answer })
  }
  const empty = rows[0].tokens
  console.table(rows.map(({ input, codePoints, tokens }) => ({
    input, codePoints, tokens, changeFromEmpty: tokens - empty,
  })))
  await save('1.15', { settings, rows, note: '差值包含模板边界处的分词变化。' })
}
