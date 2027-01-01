import { chat, describe } from '../shared/model.ts'
import { save, sizes } from '../shared/report.ts'
import { baseline, grade } from './baseline.ts'

export default async function run() {
  const settings = { temperature: 0, maxTokens: 96 }
  const rows = []
  const summary = []
  const services = []
  for (const size of sizes) {
    const service = await describe(size)
    services.push(service)
    for (const item of baseline) {
      const answer = await chat(item.messages, { ...settings, size })
      const verdict = grade(item, answer)
      rows.push({ ...item, ...answer, verdict })
      console.log(answer.model, item.id, verdict, answer.text.trim().slice(0, 40))
    }
    for (const category of new Set(baseline.map(test => test.category))) {
      const group = rows.filter(row => row.model === service.model && row.category === category)
      const counts = Object.fromEntries(['命中', '格式错误', '理解错误', '缺少证据', '缺少必要事实']
        .map(reason => [reason, group.filter(row => row.verdict === reason).length]))
      summary.push({ model: service.model, category, ...counts })
    }
  }
  console.table(summary)
  await save('1.13', {
    settings, services, summary, rows,
    scope: '仅本批 30 题。摘要和部分问答只检查字面必要词，可能漏判同义表达或误放矛盾陈述。请逐条复核。',
  })
}
