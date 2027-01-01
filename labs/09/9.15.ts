import { strict as assert } from 'node:assert'
import { database, report } from './corpus-report.ts'
import { initialize, resolve, revisions, library, question } from './corpus-library.ts'
export default async function run() {
  const result = await database('9.15', async (db) => {
    await initialize(db, revisions.slice(0, 2))
    const store = library(db)
    const old = 'A/S10-P@1#2'
    await store.rebuild()
    const before = await store.search('A', question)
    const warm = await store.search('A', question)
    const oldCitation = await resolve(db, 'A', old)
    assert.ok(warm.cached && oldCitation && before.hits.some((d) => d.version === 1))
    await store.rebuild({ tenant: 'A', version: 1 })
    const after = await store.search('A', question)
    const again = await store.search('A', question)
    const removed = await resolve(db, 'A', old)
    assert.equal(removed, null)
    assert.ok(!after.cached && again.cached && again.hits.length > 0)
    assert.ok(again.hits.every((d) => d.version === 2 && !d.body.includes('封条')))
    await store.rebuild()
    const rebuilt = await store.search('A', question)
    assert.deepEqual(rebuilt.hits, after.hits)
    return { question, before, warm, oldCitation, after, again, removed, rebuilt }
  })
  console.log(result)
  report('9.15', result)
}
