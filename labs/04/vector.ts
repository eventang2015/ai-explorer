export type Hit = { id: string; score: number }
export type Entry = { id: string; vector: number[] }

function valid(v: number[]) {
  if (!v.length || !v.every(Number.isFinite)) throw new Error('向量不能为空或包含无效数值')
}
export function dot(a: number[], b: number[]) {
  valid(a)
  valid(b)
  if (a.length !== b.length) throw new Error('维度不一致')
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i]
  if (!Number.isFinite(sum)) throw new Error('点积溢出')
  return sum
}
export function norm(a: number[]) {
  return Math.sqrt(dot(a, a))
}
export function unit(a: number[]) {
  const length = norm(a)
  if (length === 0) throw new Error('零向量没有方向')
  return a.map((n) => n / length)
}
export function cosine(a: number[], b: number[]) {
  return dot(unit(a), unit(b))
}
export function byScore(a: Hit, b: Hit) {
  return b.score - a.score || (a.id < b.id ? -1 : Number(a.id !== b.id))
}
export function scan(entries: Entry[], query: number[], k: number): Hit[] {
  if (!Number.isInteger(k) || k < 1) throw new Error('K 必须是正整数')
  return entries
    .map(({ id, vector }) => ({ id, score: cosine(query, vector) }))
    .sort(byScore)
    .slice(0, k)
}
