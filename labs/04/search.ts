import { byScore, type Hit } from './vector.ts'
import { rerank } from './bge.ts'

export type Passage = { id: string; text: string }
export const depth = 10
export const smoothing = 60

// 汉字取相邻双字，字母数字组合保留型号。词表与商业中文分词器有差异。
export function terms(text: string) {
  const tokens: string[] = []
  for (const word of text.toLowerCase().match(/[a-z0-9]+|[\p{Script=Han}]+/gu) ?? []) {
    if (/^[a-z0-9]/.test(word) || word.length === 1) tokens.push(word)
    else for (let i = 1; i < word.length; i++) tokens.push(word.slice(i - 1, i + 1))
  }
  return tokens
}

export function buildLexical(rows: Passage[]) {
  const lengths = new Map<string, number>()
  const postings = new Map<string, Map<string, number>>()
  let total = 0
  for (const { id, text } of rows) {
    if (lengths.has(id)) throw new Error('文档编号重复')
    const words = terms(text)
    lengths.set(id, words.length)
    total += words.length
    for (const word of words) {
      const list = postings.get(word) ?? new Map<string, number>()
      list.set(id, (list.get(id) ?? 0) + 1)
      postings.set(word, list)
    }
  }
  const avg = total / rows.length
  return function bm25(query: string, k = depth) {
    const scores = new Map<string, number>()
    const k1 = 1.2,
      b = 0.75
    for (const word of new Set(terms(query))) {
      const list = postings.get(word)
      if (!list) continue
      const idf = Math.log(1 + (rows.length - list.size + 0.5) / (list.size + 0.5))
      for (const [id, tf] of list) {
        const length = lengths.get(id)!
        const gain = (tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * length) / avg))
        scores.set(id, (scores.get(id) ?? 0) + idf * gain)
      }
    }
    return Array.from(scores, ([id, score]) => ({ id, score }))
      .sort(byScore)
      .slice(0, k)
  }
}

export function fuse(a: Hit[], b: Hit[], k = depth) {
  const rank = (rows: Hit[], id: string) => rows.findIndex((d) => d.id === id) + 1
  const points = (r: number) => (r ? 1 / (smoothing + r) : 0)
  return [...new Set([...a, ...b].map((d) => d.id))]
    .map((id) => {
      const bm25Rank = rank(a, id),
        vectorRank = rank(b, id)
      return { id, bm25Rank, vectorRank, score: points(bm25Rank) + points(vectorRank) }
    })
    .sort(byScore)
    .slice(0, k)
}

export async function reorder(text: string, hits: Hit[], pool: Passage[]) {
  const ordered = await rerank(
    text,
    hits.map((h) => pool.find((d) => d.id === h.id)!),
  )
  return ordered.map((r, i) => {
    const before = hits.findIndex((h) => h.id === r.id) + 1
    return { ...r, before, after: i + 1, gain: before - (i + 1) }
  })
}

export function grade(hits: Hit[], refs: string[]) {
  if (!refs.length) throw new Error('无答案题另行评估')
  const first = hits.slice(0, depth).findIndex((d) => refs.includes(d.id)) + 1
  const found = refs.filter((r) => hits.slice(0, 5).some((h) => h.id === r))
  return {
    found,
    recall5: found.length / refs.length,
    first: first || null,
    rr10: first ? 1 / first : 0,
  }
}
