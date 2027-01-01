import { chat, type Message } from '../shared/model.ts'
import { save } from '../shared/report.ts'

export function evidenceVerdict(raw: string, hasSource: boolean) {
  const text = raw.trim().replace(/[。.]$/, '')
  if (text === '资料不足') return '拒答'
  if (/^\d+$/.test(text)) return hasSource && text === '3' ? '有据回答' : '无依据断言'
  return '格式异常，人工复核'
}

export default async function run() {
  const question = '星砂计划下，音箱换货需要几张照片？'
  const settings = { temperature: 0, maxTokens: 32 }
  const rows = []
  for (const source of ['', '星砂计划规定，音箱换货需交 3 张照片。']) {
    const messages: Message[] = [
      { role: 'system', content: '只根据资料回答。仅输出一个阿拉伯数字，资料未说明时只答「资料不足」。' },
      { role: 'user', content: '资料：' + source + '\n问题：' + question },
    ]
    const answer = await chat(messages, settings)
    const verdict = answer.finish === 'stop' ? evidenceVerdict(answer.text, !!source) : '输出截断'
    rows.push({ source, messages, expected: source ? '3' : '资料不足', ...answer, verdict })
    console.log(source || '无资料', answer.text, verdict)
  }
  await save('1.16', { question, settings, rows })
}
