import preview from '../../../../labs/04/preview.json'
import { queryPg, withPg } from '../../../../labs/04/postgres'
import { scan } from '../../../../labs/04/vector'

export async function runComparison() {
  const records = []
  let timing = 0
  const values: Awaited<ReturnType<typeof queryPg>>[] = []
  await withPg(preview.documents, async (db) => {
    for (const q of preview.queries) {
      const value = await queryPg(db, q.vector)
      values.push(value)
      timing += value.elapsedMs
    }
  })
  for (const [i, q] of preview.queries.entries()) {
    const expected = scan(preview.documents, q.vector, 5)
    const actual = values[i]
    const detail = expected.map((v, j) => ({
      id: v.id,
      exact: 1 - v.score,
      dbId: actual.rows[j]?.id,
      dbDistance: actual.rows[j]?.distance,
      text: preview.documents.find((d) => d.id === actual.rows[j]?.id)?.text,
    }))
    records.push({
      question: q.text,
      detail,
      ms: actual.elapsedMs,
      plan: actual.plan,
      match: detail.every((r) => r.id === r.dbId),
    })
  }
  return { records, timing, model: preview.model, docCount: preview.documents.length }
}
