import type { PGlite } from '@electric-sql/pglite'
import { terms } from '../04/search.ts'

export type Tenant = 'A' | 'B'
type Revision = { tenant: Tenant; version: number; body: string }
type Chunk = {
  ref: string
  tenant: Tenant
  version: number
  part: number
  start_pos: number
  end_pos: number
  body: string
  passage: string
}
export const revisions: Revision[] = [
  { tenant: 'A', version: 1, body: '音箱到货破损换货。\n请拍包装封条。' },
  { tenant: 'A', version: 2, body: '音箱到货破损换货。\n请拍机身破损处和外箱面单。' },
  { tenant: 'B', version: 2, body: '音箱到货破损换货。\n请拍柜台回执和包装底部。' },
]
export const question = '音箱破损换货请拍哪些材料？'
const fragments = `SELECT c.*,r.body,substring(r.body FROM c.start_pos+1 FOR c.end_pos-c.start_pos) AS passage
  FROM corpus_parts c JOIN corpus_revs r USING(tenant,version)`

export async function initialize(db: PGlite, rows: Revision[]) {
  // 这个独立的练习库只存一份制度，门店和版本组成主键。
  await db.exec(`
    DROP TABLE IF EXISTS corpus_words,corpus_parts,corpus_revs;
    CREATE TABLE corpus_revs(tenant text,version int,body text NOT NULL,PRIMARY KEY(tenant,version));
    CREATE TABLE corpus_parts(ref text PRIMARY KEY,tenant text NOT NULL,version int NOT NULL,
      part int,start_pos int,end_pos int,FOREIGN KEY(tenant,version) REFERENCES corpus_revs ON DELETE CASCADE);
    CREATE TABLE corpus_words(word text,ref text REFERENCES corpus_parts ON DELETE CASCADE,PRIMARY KEY(word,ref));`)
  await db.transaction(async (tx) => {
    for (const { tenant, version, body } of rows) {
      await tx.query('INSERT INTO corpus_revs VALUES ($1,$2,$3)', [tenant, version, body])
      let offset = 0
      for (const [i, line] of body.split('\n').entries()) {
        const end = offset + [...line].length
        const ref = tenant + '/S10-P@' + version + '#' + (i + 1)
        await tx.query('INSERT INTO corpus_parts VALUES ($1,$2,$3,$4,$5,$6)', [
          ref,
          tenant,
          version,
          i + 1,
          offset,
          end,
        ])
        offset = end + 1
      }
    }
  })
}
export async function resolve(db: PGlite, tenant: Tenant, ref: string) {
  return (
    (await db.query<Chunk>(fragments + ' WHERE c.tenant=$1 AND c.ref=$2', [tenant, ref])).rows[0] ??
    null
  )
}
export function library(db: PGlite) {
  let generation = 0
  const cache = new Map<string, Chunk[]>()
  async function rebuild(remove?: { tenant: Tenant; version: number }) {
    await db.transaction(async (tx) => {
      if (remove)
        await tx.query('DELETE FROM corpus_revs WHERE tenant=$1 AND version=$2', [
          remove.tenant,
          remove.version,
        ])
      await tx.exec('DELETE FROM corpus_words')
      const rows = (await tx.query<Chunk>(fragments)).rows
      for (const row of rows) {
        for (const word of new Set(terms(row.passage))) {
          await tx.query('INSERT INTO corpus_words VALUES ($1,$2)', [word, row.ref])
        }
      }
    })
    generation++
    cache.clear()
  }
  async function search(tenant: Tenant, text: string) {
    if (tenant !== 'A' && tenant !== 'B') throw new Error('身份无效')
    const at = generation
    const cacheKey = JSON.stringify([tenant, at, text])
    const cached = cache.get(cacheKey)
    if (cached) return { cacheKey, cached: true, hits: cached }
    const words = [...new Set(terms(text))]
    const matches = (
      await db.query<{ ref: string }>(
        `SELECT w.ref FROM corpus_words w JOIN corpus_parts p USING(ref)
      WHERE p.tenant=$1 AND w.word=ANY($2::text[])
      GROUP BY w.ref ORDER BY count(*) DESC,w.ref`,
        [tenant, words],
      )
    ).rows
    const hits: Chunk[] = []
    for (const { ref } of matches) {
      const part = await resolve(db, tenant, ref)
      if (part) hits.push(part)
    }
    if (at !== generation) throw new Error('重建期间结果失效，请重新查询')
    cache.set(cacheKey, hits)
    return { cacheKey, cached: false, hits }
  }
  return { search, rebuild }
}
