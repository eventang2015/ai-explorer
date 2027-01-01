import preview from './preview.json' with { type: 'json' }
import { scan } from './vector.ts'
import { withPg, queryPg } from './postgres.ts'
import { save } from './store.ts'

export default async function run() {
  await withPg(preview.documents, async (db) => {
    const results = []
    for (const { text, vector } of preview.queries) {
      const reference = scan(preview.documents, vector, 5)
      const pg = await queryPg(db, vector)
      const match = reference.every(({ id }, i) => id === pg.rows[i]?.id)
      results.push({ text, reference, pg, match })
      console.log({ text, ids: pg.rows.map((d) => d.id), match, elapsedMs: pg.elapsedMs })
    }
    save('4.11', { source: 'preview.json', model: preview.model, results })
  })
}
