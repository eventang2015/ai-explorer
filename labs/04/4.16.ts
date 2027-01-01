import { comparison } from './compare.ts'
import { readCorpus, save } from './store.ts'
import { questions } from './data.ts'
import { depth, smoothing } from './search.ts'
import { model, reranker, prefix } from './bge.ts'

export default async function run() {
  const docs = readCorpus()
  const compare = comparison(docs)
  const rows: Awaited<ReturnType<typeof compare>>[] = []
  for (const q of questions) rows.push(await compare(q))
  const summary = (['bm25', 'vector', 'hybrid', 'ranked'] as const).map((name) => {
    const methods = rows.map((r) => r.methods[name]!)
    const mean = (key: 'ms' | 'recall5' | 'rr10') =>
      methods.reduce((s, d) => s + d[key], 0) / methods.length
    return {
      name,
      count: methods.length,
      recall5: mean('recall5'),
      mrr10: mean('rr10'),
      meanMs: mean('ms'),
    }
  })
  const missedAtFive = rows.flatMap(({ question: q, methods: m }) =>
    q.refs.flatMap((ref) => {
      const rank = (list: { id: string }[]) => list.findIndex((d) => d.id === ref) + 1 || null
      const ranks = {
        bm25: rank(m.bm25.hits),
        vector: rank(m.vector.hits),
        hybrid: rank(m.hybrid.hits),
        ranked: rank(m.ranked!.hits),
      }
      if (Object.values(ranks).every((r) => r && r <= 5)) return []
      return [{ id: q.id, ref, ...ranks }]
    }),
  )
  const failures = rows.flatMap(({ question: q, methods: m }) =>
    q.refs.flatMap((ref) => {
      const has = (list: { id: string }[]) => list.some((d) => d.id === ref)
      if (has(m.ranked!.hits.slice(0, 5))) return []
      const firstLoss = !has([...m.bm25.hits, ...m.vector.hits])
        ? '双路前十都缺失'
        : !has(m.hybrid.hits)
          ? '融合时跌出前十'
          : '重排后不在前五'
      return [{ id: q.id, ref, firstLoss }]
    }),
  )
  const noGain = rows
    .filter(
      ({ methods: m }) => m.ranked!.rr10 <= m.hybrid.rr10 && m.ranked!.recall5 <= m.hybrid.recall5,
    )
    .map((r) => r.question.id)
  console.table(summary)
  console.table(missedAtFive)
  console.log({ failures, noGain })
  save('4.16', {
    model,
    reranker,
    prefix,
    depth,
    smoothing,
    documentCount: docs.length,
    tie: 'id ASC',
    summary,
    missedAtFive,
    failures,
    noGain,
    rows,
  })
}
