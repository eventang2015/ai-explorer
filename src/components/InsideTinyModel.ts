// A bigram model with a hand-specified vocabulary and candidate mask.
// Fit a separate pair of logits for each context using conditional cross-entropy.
import { distribution } from './inside-probability.ts'

export const examples = [
  ['换货', '申请', '已经', '提交'],
  ['换货', '申请', '已经', '撤销'],
  ['换货', '申请', '需要', '照片'],
  ['换货', '申请', '需要', '订单号'],
]
export const starter = [4, 1, 2, 1]
export type Snapshot = { counts: number[]; epochs: number }
export function validSnapshot(data: unknown): data is Snapshot {
  if (!data || typeof data !== 'object') return false
  const row = data as Snapshot
  return (
    Array.isArray(row.counts) &&
    row.counts.length === examples.length &&
    row.counts.some((n) => n > 0) &&
    row.counts.every((n) => Number.isInteger(n) && n >= 0 && n <= 9) &&
    Number.isInteger(row.epochs) &&
    row.epochs > 0 &&
    row.epochs <= 100
  )
}

function fitRow(counts: number[], epochs: number) {
  const n = counts.reduce((a, b) => a + b, 0)
  const target = counts.map((v) => v / n)
  let logits = counts.map(() => 0)
  for (let pass = 0; pass < epochs; pass++) {
    const { probabilities } = distribution(logits, 1)
    logits = logits.map((v, i) => v + 0.5 * (target[i] - probabilities[i]))
  }
  const { probabilities } = distribution(logits, 1)
  const loss = target.reduce((s, y, i) => s - y * Math.log(probabilities[i]), 0)
  return { logits, loss, probabilities }
}
export function fitTiny({ counts, epochs }: Snapshot) {
  const table = new Map<string, Map<string, number>>()
  examples.forEach((words, i) => {
    const parts = [...words, '停止']
    words.forEach((context, j) => {
      const row = table.get(context) ?? new Map<string, number>()
      const next = parts[j + 1]
      row.set(next, (row.get(next) ?? 0) + counts[i])
      table.set(context, row)
    })
  })
  const model = new Map<string, ReturnType<typeof fitRow> & { names: string[]; counts: number[] }>()
  for (const [key, row] of table) {
    const counts = Array.from(row.values())
    if (!counts.some(Boolean)) continue
    model.set(key, { names: Array.from(row.keys()), counts, ...fitRow(counts, epochs) })
  }
  return model
}
export function readTiny(
  model: ReturnType<typeof fitTiny>,
  context: string,
  temperature: number,
  draw: number | null,
) {
  const row = model.get(context)
  if (!row) return null
  const p = distribution(row.logits, temperature).probabilities
  const next =
    row.names.length === 1 ? 0 : draw === null ? Number(p[1] > p[0]) : Number(draw >= p[0])
  return { ...row, p, next: row.names[next] }
}

// Signed features encode request type and a decorative paper color, both available before prediction.
// Color is deliberately correlated with the target in training only.
export function fitCards(steps: number, withColor: boolean) {
  let language = 0,
    color = 0
  for (let i = 0; i < steps; i++) {
    const residual = 1 - language - 2 * color
    language += 0.15 * residual
    if (withColor) color += 0.3 * residual
  }
  const train = language + 2 * color,
    held = language - 2 * color
  return { language, color, train, held, trainError: (1 - train) ** 2, heldError: (1 - held) ** 2 }
}
