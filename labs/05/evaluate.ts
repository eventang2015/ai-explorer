import type { DatabaseSync } from 'node:sqlite'
import { type Policy, type Question, type Shop } from '../04/data.ts'
import { sources } from '../04/store.ts'
import { grade } from '../04/search.ts'
import { allowed, extract, key, live, main, retrieve, type Scope } from './pipeline.ts'

export const modes = ['none', 'automatic', 'oracle'] as const
type Mode = (typeof modes)[number]

// 独立评分，只在生成完成后读参考编号。每个条款恰有一句正文。
export function audit(
  cited: Policy[],
  refs: string[],
  input: Policy[],
  catalog: Policy[],
  shop: Shop = 'A',
) {
  const claims = cited.map((c) => {
    const current = catalog.find((d) => key(d) === key(c))
    const inInput = input.some((d) => key(d) === key(c) && d.text === c.text && live(d, shop))
    const valid =
      !!current && live(current, shop) && live(c, shop) && current.text === c.text && inInput
    return { key: key(c), quote: c.text, inInput, valid, supported: valid && refs.includes(c.id) }
  })
  const missed = refs.filter((id) => !claims.some((c, i) => c.supported && cited[i].id === id))
  return {
    claims,
    missed,
    correct: claims.filter((c) => c.supported).length,
    required: claims.length + missed.length,
  }
}

// 在本套开发样本上选的阈值，跨模型或换数据时需要重新验证。只读分数，不读标签。
export const floor = 5.5
export const gap = 1.1
export function shortlist(trace: Awaited<ReturnType<typeof retrieve>>) {
  return trace.context.filter(
    (_, i) =>
      trace.ranked[i].score >= floor && trace.ranked[0].score - trace.ranked[i].score <= gap,
  )
}
export async function evaluate(
  db: DatabaseSync,
  question: Question,
  scope: Scope = main,
  compact = true,
  constrained = true,
) {
  if (!allowed(scope)) return { question, scope, blocked: true as const, groups: [] }
  const trace = await retrieve(db, question.text, scope)
  const catalog = sources(db, scope.identity)
  const refs = question.refs
  const recall5 = refs.length ? grade(trace.ranked, refs).recall5 : null
  const groups = []
  for (const mode of modes) {
    const input =
      mode === 'none'
        ? []
        : mode === 'automatic'
          ? compact
            ? shortlist(trace)
            : trace.context
          : refs.map((id) => catalog.find((d) => d.id === id)!)
    const result = await extract(question.text, input, scope.identity, compact, constrained)
    const check = audit(result.citations, refs, input, catalog, scope.identity)
    const failure = !refs.length
      ? result.state === 'refusal'
        ? null
        : '无答案仍选择条款或输出无效'
      : refs.some((id) => !trace.ranked.slice(0, 5).some((h) => h.id === id)) &&
          mode === 'automatic'
        ? '未召回'
        : refs.some((id) => !input.some((d) => d.id === id))
          ? '未进入上下文'
          : check.missed.length || check.correct !== check.required
            ? '阅读或引用错误'
            : null
    groups.push({ mode, input, ...result, check, failure })
  }
  return { question, scope, blocked: false as const, trace, recall5, groups }
}
type Row = Awaited<ReturnType<typeof evaluate>>
function ratio(a: number, b: number) {
  return b > 0 ? a / b : null
}
export function summarize(rows: Row[], mode: Mode) {
  const usable = rows.filter((r) => !r.blocked)
  const groups = usable.map((r) => r.groups.find((g) => g.mode === mode)!)
  const known = usable.filter((r) => r.question.refs.length)
  const unknown = usable.filter((r) => !r.question.refs.length)
  const matches = (r: (typeof usable)[number]) =>
    r.groups.find((g) => g.mode === mode)!.state === 'refusal'
  const refused = unknown.filter(matches).length
  const misrefused = known.filter(matches).length
  const correct = groups.reduce((s, g) => s + g.check.correct, 0)
  const required = groups.reduce((s, g) => s + g.check.required, 0)
  const recall5 =
    mode === 'automatic'
      ? ratio(
          known.reduce((s, r) => s + r.recall5!, 0),
          known.length,
        )
      : null
  const refusalRate = ratio(refused, unknown.length)
  const citationAccuracy = ratio(correct, required)
  const denied = rows.filter((r) => !allowed(r.scope))
  const isolation =
    denied.length > 0 && denied.every((r) => r.blocked && !r.groups.length && !('trace' in r))
  return {
    mode,
    known: known.length,
    unknown: unknown.length,
    denied: denied.length,
    isolation,
    recall5,
    refused,
    refusalRate,
    misrefused,
    invalid: groups.filter((g) => g.state === 'invalid').length,
    correct,
    required,
    citationAccuracy,
    passed:
      mode === 'automatic' &&
      isolation &&
      (recall5 ?? 0) >= 0.9 &&
      (refusalRate ?? 0) >= 0.8 &&
      (citationAccuracy ?? 0) >= 0.9,
  }
}
