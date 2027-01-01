export const cues = ['换', '退款', '不想退款']
export const tickets = ['我不想退款了，直接换一个', '我不想换了，直接退款', '音箱有杂音']
export const initialWeights = [1, -2, 0, 0]

export function classify(text: string, weights: number[]) {
  const x = [...cues.map((c) => Number(text.includes(c))), 1]
  const terms = x.map((v, i) => v * weights[i])
  const sum = terms.reduce((a, b) => a + b, 0)
  return { x, terms, sum, decision: !text.trim() || !sum ? '转人工' : sum > 0 ? '换货' : '退款' }
}

// One fixed sample, x=1 and y=2, with the half-squared loss.
export function descent(rate: number, steps: number, initial = 0) {
  let w = initial
  return Array.from({ length: steps + 1 }, (_, step) => {
    const slope = w - 2
    const loss = slope ** 2 / 2
    const state = { w, loss, slope, step }
    w -= rate * slope
    return state
  })
}

export const dot = (x: number[], y: number[]) => x.reduce((sum, a, i) => sum + a * y[i], 0)
export const columns = (m: number[][]) => m[0].map((_, j) => m.map((row) => row[j]))
export function multiply(a: number[][], b: number[][]) {
  if (!a.every((row) => row.length === b.length)) throw new Error('左矩阵列数须等于右矩阵行数')
  return a.map((row) => columns(b).map((col) => dot(row, col)))
}

type Pair = { a: string; b: string; count: number }
export function combine(word: string[], pair: Pair) {
  const tokens: string[] = []
  for (let i = 0; i < word.length; i++) {
    if (word[i] === pair.a && word[i + 1] === pair.b) {
      tokens.push(pair.a + pair.b)
      i++
    } else tokens.push(word[i])
  }
  return tokens
}

export function bpe(text: string, test: string, limit = 8) {
  const split = (s: string) =>
    s
      .trim()
      .split(/\s+/u)
      .filter(Boolean)
      .map((word) => Array.from(word))
  let words = split(text)
  let encoded = split(test)
  const history = []
  for (let round = 0; round <= limit; round++) {
    const counts = new Map<string, Pair>()
    for (const word of words) {
      for (let i = 0; i + 1 < word.length; i++) {
        const a = word[i],
          b = word[i + 1]
        const id = JSON.stringify([a, b])
        const pair = counts.get(id) ?? { a, b, count: 0 }
        pair.count++
        counts.set(id, pair)
      }
    }
    // Stable order breaks ties by the first occurrence in this round.
    const pairs = [...counts.values()].sort((p, q) => q.count - p.count)
    history.push({ words, encoded, pairs, round })
    if (!pairs.length) break
    words = words.map((w) => combine(w, pairs[0]))
    encoded = encoded.map((w) => combine(w, pairs[0]))
  }
  return history
}

export const clauses = [
  [2, 6],
  [6, 2],
]
export const distances = (x: number, y: number) => clauses.map(([a, b]) => Math.hypot(x - a, y - b))

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
export function normalize(values: number[]) {
  const total = sum(values)
  return values.map((v) => v / total)
}
export function softmax(logits: number[]) {
  const peak = Math.max(...logits)
  return normalize(logits.map((v) => Math.exp(v - peak)))
}

export function attend(q: number[], keys: number[][], values: number[][], active = keys.length) {
  const scores = keys.map((k) => dot(q, k))
  const scaled = scores.map((s) => s / Math.sqrt(q.length))
  const weights = softmax(scaled.map((s, i) => (i < active ? s : -Infinity)))
  const output = columns(values).map((col) => dot(weights, col))
  return { scores, scaled, weights, output }
}

export const end = '〈结束〉'
export const corpus = [
  ['请', '提供', '凭证', end],
  ['请', '提供', '照片', end],
  ['请', '确认', '订单号', end],
  ['已', '收到', '申请', end],
  ['已', '完成', '换货', end],
]

export function predict(prefix: string[]) {
  const matching = corpus.filter((row) => prefix.every((word, i) => row[i] === word))
  const counts = new Map<string, number>()
  for (const row of matching) {
    const token = row[prefix.length]
    if (token) counts.set(token, (counts.get(token) ?? 0) + 1)
  }
  return [...counts]
    .map(([token, count]) => ({ token, count, p: count / matching.length }))
    .sort((a, b) => b.count - a.count)
}

export function greedy(prefix: string[], max: number) {
  const result = [...prefix]
  while (result.length < max) {
    const best = predict(result)[0]
    if (!best) break
    result.push(best.token)
  }
  return result
}

// This exercise specifies temperature, then top-k, then nucleus filtering.
export function sample(logits: number[], t: number, k: number, p: number) {
  const original = softmax(logits.map((x) => x / t))
  const rank = original.map((_, i) => i).sort((a, b) => original[b] - original[a])
  const afterK = normalize(original.map((v, i) => (rank.indexOf(i) < k ? v : 0)))
  const kept = new Set<number>()
  let total = 0
  for (const i of rank.slice(0, k)) {
    kept.add(i)
    total += afterK[i]
    if (p < 1 && total >= p) break
  }
  const final = normalize(afterK.map((v, i) => (kept.has(i) ? v : 0)))
  return { original, afterK, final }
}

export function choose(probabilities: number[], draw: number) {
  let cumulative = 0
  for (let i = 0; i < probabilities.length; i++) {
    cumulative += probabilities[i]
    if (draw < cumulative) return i
  }
  return probabilities.lastIndexOf(Math.max(...probabilities))
}

export function kv(
  tokens: number,
  layers: number,
  heads: number,
  dim: number,
  bytes: number,
  batch: number,
) {
  const perToken = 2 * layers * heads * dim * bytes
  const total = tokens * perToken * batch
  return { perToken, total, mib: total / 2 ** 20 }
}
