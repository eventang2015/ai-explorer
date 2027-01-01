import { documents } from '../../../../labs/04/data.ts'
export const reference = documents.find((d) => d.id === 'S10-P')!
export const pool = ['S10-P', 'S10-T', 'S10-N'].map((id) => documents.find((d) => d.id === id)!)
export const code = (id: string) => 'A/' + id + '@2#1'
export const facts = ['签收时发现破损', '机身破损处', '外箱面单']
export function contains(body: string) {
  return facts.every((term) => body.includes(term))
}
export const answer = '请拍机身破损处和外箱面单。'
export function evidence(fault: number) {
  const chunks = pool.map((d) => ({ id: code(d.id), body: d.body }))
  const target = chunks[0].id
  const indexed = chunks.filter((c) => fault !== 1 || c.id !== target)
  const candidates = indexed.filter((c) => fault !== 2 || c.id !== target)
  const context = candidates.filter((c) => fault !== 3 || c.id !== target)
  const chosen = context.find((c) => contains(c.body))
  const citation = chosen && fault !== 4 ? chosen.id : undefined
  const stages = [indexed, candidates, context]
  const missed = stages.findIndex((list) => !list.some((c) => c.id === target))
  return {
    chunks,
    stages,
    citation,
    reply: chosen ? answer : '资料不足，需要核对照片要求。',
    failure: missed >= 0 ? missed + 1 : citation ? 0 : 4,
  }
}

export const intro = '音箱S10到货换货须知。'
export const source = intro + reference.body + '照片须清晰。'
export function split(size: number, overlap: number) {
  if (
    !Number.isInteger(size) ||
    size < 1 ||
    !Number.isInteger(overlap) ||
    overlap < 0 ||
    overlap >= size
  )
    throw Error('重叠必须小于块长')
  const chars = Array.from(source)
  const output = []
  for (let offset = 0; offset < chars.length; offset += size - overlap) {
    const raw = chars.slice(offset, offset + size)
    const text = raw.join('')
    output.push({
      start: offset + 1,
      end: offset + raw.length,
      text,
      complete: contains(text),
      facts: facts.map((f) => text.includes(f)),
    })
    if (offset + size >= chars.length) break
  }
  return output
}
export function version(day: number, start: number, end: number, unknown: boolean) {
  const status = [day < end, day >= start]
  const conflict = unknown || status[0] === status[1]
  return { status, conflict, chosen: conflict ? 0 : status[0] ? 1 : 2 }
}
