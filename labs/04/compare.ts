import { buildLexical, depth, fuse, grade, reorder } from './search.ts'
import { queryVector } from './bge.ts'
import { scan } from './vector.ts'
import type { Question } from './data.ts'
import type { Encoded } from './store.ts'

export function comparison(rows: Encoded[]) {
  const keyword = buildLexical(rows)
  return async function compare(question: Question, withRerank = true) {
    const { text, refs } = question
    const start = performance.now()
    const bm25 = keyword(text)
    const t1 = performance.now()
    const vector = scan(rows, await queryVector(text), depth)
    const t2 = performance.now()
    const hybrid = fuse(bm25, vector)
    const t3 = performance.now()
    const ranked = withRerank ? await reorder(text, hybrid, rows) : []
    const end = performance.now()
    return {
      question,
      stepsMs: {
        bm25: t1 - start,
        vector: t2 - t1,
        rrf: t3 - t2,
        rerank: withRerank ? end - t3 : null,
      },
      methods: {
        bm25: { hits: bm25, ...grade(bm25, refs), ms: t1 - start },
        vector: { hits: vector, ...grade(vector, refs), ms: t2 - t1 },
        hybrid: { hits: hybrid, ...grade(hybrid, refs), ms: t3 - start },
        ranked: withRerank ? { hits: ranked, ...grade(ranked, refs), ms: end - start } : null,
      },
    }
  }
}
