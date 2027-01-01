import { documents, questions } from './data.ts'
import { model, prefix, queryVector } from './bge.ts'
import { encodeCorpus, save, validEmbedding } from './store.ts'
export default async function run() {
  const start = performance.now()
  const rows = await encodeCorpus(documents)
  const query = { ...questions[0], vector: await queryVector(questions[0].text) }
  for (const row of [...rows, query]) validEmbedding(row.vector)
  if (new Set(rows.map((d) => d.id)).size !== rows.length) throw new Error('编号重复')
  const elapsedMs = performance.now() - start
  console.log({
    model,
    count: rows.length,
    first: rows[0].id,
    dimensions: query.vector.length,
    elapsedMs,
  })
  save('4.09', { model, prefix, elapsedMs, questions, documents: rows, query })
}
