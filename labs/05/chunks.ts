import type { Policy } from '../04/data.ts'

export const methods = ['fixed', 'paragraph', 'section'] as const
export type Strategy = (typeof methods)[number]
export function split(d: Policy, method: Strategy, size = 18) {
  if (!Number.isInteger(size) || size <= 0) throw new Error('块长必须为正整数')
  const [condition, ...rest] = d.body.split('，')
  const paragraphs = rest.length ? [condition + '，', rest.join('，')] : [d.body]
  const original = d.title + '\n' + paragraphs.join('\n')
  const chunks: string[] = []
  if (method === 'fixed') {
    for (let offset = 0; offset < original.length; offset += size)
      chunks.push(original.slice(offset, offset + size))
  } else if (method === 'paragraph') chunks.push(...paragraphs.map((p) => d.title + '\n' + p))
  else chunks.push(original)
  return chunks.map((text, i) => ({
    id: d.id + '#' + (i + 1),
    source: d.id,
    text,
    complete: text.replaceAll('\n', '').includes(d.body),
  }))
}
