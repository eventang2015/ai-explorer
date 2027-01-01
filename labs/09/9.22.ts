import { strict as assert } from 'node:assert'
import { database, report } from './corpus-report.ts'

const releases = [
  { version: 1, model: 'desk-0.5b', prompt: '先确认订单号。', tools: ['order'] },
  {
    version: 2,
    model: 'desk-1.5b',
    prompt: '先查订单，涉及换货时查本店制度。',
    tools: ['order', 'policy'],
  },
]
export default async function run() {
  await database('9.22', async (db) => {
    await db.exec(`
      DROP TABLE IF EXISTS agent_runs,agent_current,agent_defs;
      CREATE TABLE agent_defs(version int PRIMARY KEY,model text,prompt text,tools jsonb);
      CREATE TABLE agent_current(slot int PRIMARY KEY CHECK(slot=1),version int REFERENCES agent_defs);
      CREATE TABLE agent_runs(id text PRIMARY KEY,version int NOT NULL REFERENCES agent_defs);`)
    for (const release of releases) {
      await db.transaction(async (tx) => {
        await tx.query('INSERT INTO agent_defs VALUES ($1,$2,$3,$4::jsonb)', [
          release.version,
          release.model,
          release.prompt,
          JSON.stringify(release.tools),
        ])
        await tx.query(
          'INSERT INTO agent_current VALUES(1,$1) ON CONFLICT(slot) DO UPDATE SET version=EXCLUDED.version',
          [release.version],
        )
      })
      await db.query('INSERT INTO agent_runs SELECT $1,version FROM agent_current', [
        'run-' + release.version,
      ])
    }
  })
  const result = await database('9.22', async (db) => {
    const load = async (id: string) =>
      (
        await db.query<(typeof releases)[number]>(
          'SELECT d.* FROM agent_runs r JOIN agent_defs d ON r.version=d.version WHERE r.id=$1',
          [id],
        )
      ).rows[0] ?? null
    const first = await load('run-1')
    const second = await load('run-2')
    const missing = await load('run-3')
    assert.deepEqual(first, releases[0])
    assert.deepEqual(second, releases[1])
    assert.equal(missing, null)
    return { first, second, missing, simulatedRuns: true }
  })
  console.log(result)
  report('9.22', result)
}
