import { withPg, queryPg } from './postgres.ts'
import { readCorpus, save } from './store.ts'
import { queryVector } from './bge.ts'
import { questions } from './data.ts'

export default async function run() {
  const rows = readCorpus()
  const text = questions[0].text
  const query = await queryVector(text)
  await withPg(rows, async (db) => {
    const exact = await queryPg(db, query, false)
    await db.exec('CREATE INDEX hnsw_docs ON docs USING hnsw(embedding vector_cosine_ops);')
    const natural = await queryPg(db, query, false)
    // 保留原计划。为了观察小表索引，另外做一次禁用顺序扫描的对照。
    await db.exec('SET enable_seqscan = off; SET hnsw.ef_search = 10')
    const attempt = await queryPg(db, query, false)
    const used = attempt.plan.some((line) => /Index Scan using hnsw_docs/i.test(line))
    const recall = used
      ? attempt.rows.filter((d) => exact.rows.some((e) => e.id === d.id)).length / 5
      : null
    const result = {
      text,
      exact,
      natural,
      attempt,
      used,
      recall,
      note: used ? '单题实测，不代表吞吐量' : '未见目标索引扫描，请检查计划、排序表达式与距离算子',
    }
    console.log({
      used,
      recall,
      exactMs: exact.elapsedMs,
      attemptMs: attempt.elapsedMs,
      plan: attempt.plan.filter((line) => line.includes('Scan')),
      note: result.note,
    })
    save('4.12', result)
  })
}
