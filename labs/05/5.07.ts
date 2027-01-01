import { documents, questions } from '../04/data.ts'
import { embed, queryVector } from '../04/bge.ts'
import { scan } from '../04/vector.ts'
import { save } from '../04/store.ts'
import { methods, split } from './chunks.ts'
export default async function run() {
  const queries = []
  for (const q of questions) queries.push({ ...q, vector: await queryVector(q.text) })
  const results = []
  for (const method of methods) {
    const chunks = documents.flatMap((d) => split(d, method))
    const vectors = await embed(chunks.map((c) => c.text))
    const entries = chunks.map((d, i) => ({ id: d.id, vector: vectors[i] }))
    const rows = queries.map(({ id, refs, vector }) => {
      const input = scan(entries, vector, 5).map((h) => chunks.find((c) => c.id === h.id)!)
      const sources = [...new Set(input.map((c) => c.source))]
      const found = refs.filter((r) => sources.includes(r))
      const complete = refs.filter((r) => input.some((c) => c.source === r && c.complete))
      return {
        id,
        refs,
        input,
        found,
        complete,
        recall5: found.length / refs.length,
        intact5: complete.length / refs.length,
        chars: input.map((c) => c.text).join('\n').length,
      }
    })
    const avg = (key: 'recall5' | 'intact5' | 'chars') =>
      rows.reduce((n, r) => n + r[key], 0) / rows.length
    const summary = {
      method,
      chunks: chunks.length,
      recall5: avg('recall5'),
      intact5: avg('intact5'),
      meanChars: avg('chars'),
    }
    results.push({ summary, rows, chunks })
    console.log(
      summary,
      chunks.filter((c) => c.source === 'S10-P'),
    )
  }
  save('5.07', results)
}
