export const texts = [
  { id: 'P', text: '音箱 破损 换货 照片' },
  { id: 'T', text: '音箱 换货 期限' },
  { id: 'N', text: '音箱 未拆封 换货 截图' },
]
export function tokenize(s: string) {
  return [...new Set(s.trim().split(/\s+/u).filter(Boolean))]
}
export function postings(rows: typeof texts) {
  const index = new Map<string, string[]>()
  for (const { id, text } of rows) {
    for (const t of tokenize(text)) index.set(t, [...(index.get(t) ?? []), id])
  }
  return index
}
export function lookup(rows: typeof texts, query: string, all: boolean) {
  const index = postings(rows)
  const terms = tokenize(query)
  return rows
    .filter(({ id }) => {
      const matched = terms.filter((t) => index.get(t)?.includes(id))
      return matched.length > 0 && (!all || matched.length === terms.length)
    })
    .map((d) => d.id)
}
export function bm25(tf: number, len: number, b: number) {
  const counts = [tf, 2, 0],
    lengths = [len, 10, 10]
  const mean = (len + 20) / 3
  const df = counts.filter((t) => t > 0).length
  const idf = Math.log(1 + (3 - df + 0.5) / (df + 0.5))
  const records = counts.map((count, i) => {
    const norm = 1.2 * (1 - b + (b * lengths[i]) / mean)
    const gain = (count * 2.2) / (count + norm)
    return { id: 'ABC'[i], tf: count, len: lengths[i], norm, gain, score: idf * gain }
  })
  return { mean, idf, df, records }
}
export const first = ['S10-N', 'S10-P', 'S10-T']
export const second = ['S10-P', 'S11-P', 'S10-N']
export function fuse(a: string[], b: string[], c: number) {
  const contribution = (rank: number) => (rank ? 1 / (rank + c) : 0)
  return [...new Set([...a, ...b])]
    .map((id) => {
      const left = a.indexOf(id) + 1,
        right = b.indexOf(id) + 1
      return { id, left, right, score: contribution(left) + contribution(right) }
    })
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
}
