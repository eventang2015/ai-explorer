import { openIndex } from '../04/store.ts'
import { retrieve, extract, key } from '../05/pipeline.ts'
import { shortlist } from '../05/evaluate.ts'
export async function askPolicy(question: string, shop: string) {
  if (shop !== 'A' && shop !== 'B') return { error: '门店不可用' }
  const db = openIndex()
  try {
    const trace = await retrieve(db, question, { identity: shop, requested: shop })
    const initial = await extract(question, trace.context, shop, true, true)
    const baseline = { answer: initial.answer, sources: initial.citations.map(key) }
    const candidates = trace.context.map(key)
    const filtered = shortlist(trace)
    const asksForTime = /到账/.test(question) && /哪天|几天|多久|几点|何时/.test(question)
    const evidence = asksForTime
      ? filtered.filter((d) => /到账/.test(d.text) && /\d+\s*(?:个工作日|天|小时)/.test(d.text))
      : filtered
    if (!evidence.length)
      return {
        state: 'refusal',
        answer: '资料不足，请人工核对。',
        reason: asksForTime ? '没有同时说明到账和时长的条款' : '无候选通过重排阈值',
        sources: [],
        candidates,
        baseline,
      }
    const result = await extract(question, evidence, shop, true, true)
    return {
      state: result.state,
      answer: result.answer,
      sources: result.citations.map(key),
      candidates,
      baseline,
    }
  } finally {
    db.close()
  }
}
