import { PGlite } from '@electric-sql/pglite'
import { vector } from '@electric-sql/pglite-pgvector'
import type { Entry } from './vector.ts'

export async function withPg(rows: Entry[], exercise: (db: PGlite) => Promise<void>) {
  const db = new PGlite({ extensions: { vector } })
  try {
    await db.exec(
      'CREATE EXTENSION vector; CREATE TABLE docs (id TEXT PRIMARY KEY, embedding vector(512));',
    )
    for (const d of rows)
      await db.query('INSERT INTO docs VALUES ($1,$2::vector)', [d.id, JSON.stringify(d.vector)])
    await db.exec('ANALYZE docs')
    await exercise(db)
  } finally {
    await db.close()
  }
}

export async function queryPg(db: PGlite, v: number[], stable = true) {
  // HNSW 只按一个距离表达式排序。另加 id 键时优化器可能选择顺序扫描。
  const sql =
    'SELECT id, embedding <=> $1::vector AS distance FROM docs ORDER BY distance' +
    (stable ? ',id' : '') +
    ' LIMIT 5'
  const params = [JSON.stringify(v)]
  const plan = (await db.query<{ 'QUERY PLAN': string }>('EXPLAIN ' + sql, params)).rows.map(
    (r) => r['QUERY PLAN'],
  )
  const start = performance.now()
  const rows = (await db.query<{ id: string; distance: number }>(sql, params)).rows
  return { plan, rows, elapsedMs: performance.now() - start }
}
