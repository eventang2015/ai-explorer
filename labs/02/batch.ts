import { baseline } from '../01/baseline.ts'
import { chat, describe, type Answer, type Message } from '../shared/model.ts'
import { save, sizes } from '../shared/report.ts'
import { cases, extractMessages, inspect, route, unbox } from './orders.ts'

type Generate = (messages: Message[]) => Promise<Answer>
export async function extract(input: string, generate: Generate) {
  const attempts = []
  let messages = extractMessages(input)
  for (let index = 0; index < 2; index++) {
    const answer = await generate(messages)
    const raw = inspect(answer.text, input)
    const repaired = inspect(unbox(answer.text), input)
    const checked = answer.finish === 'stop'
      ? repaired
      : { parsed: false, fields: null, issue: '请缩短输出，必须正常结束。' }
    attempts.push({ messages, answer, raw, checked })
    if (!checked.issue) break
    // 重试只使用原文和可由程序检测的错误，不把人工答案交给模型。
    messages = extractMessages(input)
    messages.push({ role: 'user', content: checked.issue })
  }
  const last = attempts.at(-1)!
  const first = attempts[0]
  return {
    attempts, first: first.answer.finish === 'stop' ? first.raw : first.checked,
    final: last.checked, next: route(last.checked),
  }
}

type Row = typeof cases[number] & Awaited<ReturnType<typeof extract>> & { model: string }
export function rates(rows: Row[], pass: 'first' | 'final') {
  const total = rows.length
  const missing = rows.filter(row => row.expected.orderId === null)
  const hit = (ok: (row: Row) => boolean, sample = rows) => ({
    count: sample.filter(ok).length, total: sample.length,
    rate: sample.length ? sample.filter(ok).length / sample.length : null,
  })
  return {
    total, parse: hit(r => r[pass].parsed), schema: hit(r => !!r[pass].fields),
    intent: hit(r => r[pass].fields?.intent === r.expected.intent),
    orderId: hit(r => r[pass].fields?.orderId === r.expected.orderId),
    both: hit(r => r[pass].fields?.intent === r.expected.intent && r[pass].fields?.orderId === r.expected.orderId),
    missingOnly: hit(r => r[pass].fields?.orderId === null, missing),
  }
}

export async function collect() {
  const rows: Row[] = []
  const services = []
  const comparison = []
  const settings = { temperature: 0, maxTokens: 96 }
  for (const size of sizes) {
    const info = await describe(size)
    services.push(info)
    const generate: Generate = messages => chat(messages, { size, ...settings })
    const original = baseline[5] // 1.13 的 B06，同一张工单
    const summary = await generate(original.messages)
    for (const test of cases) {
      const result = await extract(test.input, generate)
      const row = { ...test, ...result, model: info.model }
      rows.push(row)
      if (test.input === original.input) comparison.push({ original, summary, row })
      console.log(info.model, test.id, result.attempts.length, result.final.fields, result.next)
    }
  }
  const metrics = services.map(({ model }) => {
    const group = rows.filter(r => r.model === model)
    return { model, first: rates(group, 'first'), final: rates(group, 'final') }
  })
  const mistakes = rows.filter(row => row.final.fields && row.final.fields.intent !== row.expected.intent)
  const report = {
    settings, services, comparison, rows, metrics, mistakes: mistakes.map(row => [row.model, row.id]),
    note: '最终结果允许移除完整代码围栏，首次未通过程序检查才重试一次。统计均按本批题目数，missingOnly 只看应为空的题。',
  }
  await save('2.10', report)
  return report
}
