import { strict as assert } from 'node:assert'
import { embed, queryVector } from '../04/bge.ts'
import { documents, previewIds, questions } from '../04/data.ts'
import { queryPg, withPg } from '../04/postgres.ts'
import {
  build,
  neighbors,
  previous,
  next,
  simulate,
  type Index,
  type Representation,
} from './corpus-migrate.ts'
import { report } from './corpus-report.ts'
import type { PGlite } from '@electric-sql/pglite'

function bind(db: PGlite, index: Index) {
  return async function query(encoded: Representation) {
    const expected = neighbors(index, encoded)
    const hits = (await queryPg(db, encoded.vector)).rows.slice(0, 3)
    assert.deepEqual(
      hits.map((d) => d.id),
      expected.map((d) => d.id),
    )
    return { space: index.space, hits }
  }
}

export default async function run() {
  const pool = previewIds.map((id) => documents.find((d) => d.id === id)!)
  const vectors = await embed(pool.map((d) => d.text))
  const original = pool.map((d, i) => ({ space: previous, id: d.id, vector: vectors[i] }))
  const old = build(previous, original)
  const text = questions[0].text
  const q = { space: previous, vector: await queryVector(text) }
  await withPg(old.rows, async (db1) => {
    const primary = { search: bind(db1, old), encode: () => q }
    let active = primary
    const pinned = active
    const before = await active.search(active.encode())
    const migrated = build(
      next,
      original.map((d) => ({ id: d.id, ...simulate(d) })),
    )
    await withPg(migrated.rows, async (db2) => {
      const shadow = { search: bind(db2, migrated), encode: () => simulate(q) }
      const staged = await shadow.search(shadow.encode())
      assert.deepEqual(
        staged.hits.map((d) => d.id),
        before.hits.map((d) => d.id),
      )
      active = shadow
      const after = await active.search(active.encode())
      const inFlight = await pinned.search(pinned.encode())
      await assert.rejects(active.search(q), /错配/)
      active = primary
      const rollback = await active.search(active.encode())
      assert.deepEqual(rollback, before)
      assert.deepEqual(inFlight, before)
      const result = {
        text,
        previous,
        next,
        previewIds,
        before,
        staged,
        after,
        inFlight,
        rollback,
        rejectedMismatch: true,
        secondRealModel: false,
        simulation: '逆序排列同一条向量的 512 个坐标',
      }
      console.log(result)
      report('9.17', result)
    })
  })
}
