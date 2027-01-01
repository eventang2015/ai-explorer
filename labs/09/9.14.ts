import { strict as assert } from 'node:assert'
import { database, report } from './corpus-report.ts'
import { initialize, resolve, revisions } from './corpus-library.ts'
export default async function run() {
  const input = revisions.slice(0, 2)
  await database('9.14', (db) => initialize(db, input))
  const result = await database('9.14', async (db) => {
    const rows = []
    for (const row of input) {
      const lines = row.body.split('\n')
      for (const [i, line] of lines.entries()) {
        const ref = row.tenant + '/S10-P@' + row.version + '#' + (i + 1)
        const part = await resolve(db, row.tenant, ref)
        assert.equal(part?.body, row.body)
        assert.equal(part?.passage, line)
        rows.push(part)
      }
    }
    const unknown = await resolve(db, 'A', 'A/S10-P@3#2')
    assert.equal(unknown, null)
    return { rows, unknown }
  })
  console.table(result.rows)
  report('9.14', result)
}
