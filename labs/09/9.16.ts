import { strict as assert } from 'node:assert'
import { database, report } from './corpus-report.ts'
import { initialize, resolve, revisions, library, question } from './corpus-library.ts'
export default async function run() {
  const result = await database('9.16', async (db) => {
    await initialize(db, revisions.slice(1))
    const store = library(db)
    await store.rebuild()
    const a = await store.search('A', question)
    const warmA = await store.search('A', question)
    const b = await store.search('B', question)
    const warmB = await store.search('B', question)
    const denied = await resolve(db, 'B', 'A/S10-P@2#2')
    assert.equal(denied, null)
    assert.ok(!a.cached && warmA.cached && !b.cached && warmB.cached)
    for (const [tenant, res] of [
      ['A', warmA],
      ['B', warmB],
    ] as const) {
      assert.ok(
        res.hits.length === 2 &&
          res.hits.every((d) => d.tenant === tenant && d.ref.startsWith(tenant + '/')),
      )
      assert.equal(res.hits[0].body, revisions.find((d) => d.tenant === tenant && d.version === 2)?.body)
    }
    return { question, a, warmA, b, warmB, denied }
  })
  console.log(result)
  report('9.16', result)
}
