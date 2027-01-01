import { strict as assert } from 'node:assert'
import { database, report } from './corpus-report.ts'
import { init, ledger } from './ledger-usage.ts'
export default async function run() {
  const replay = await database('9.33', async (db) => {
    await init(db)
    const { reserve, settle, uncertain, balance } = ledger(db)
    const rows: { step: string; outcome: string; free: number; held: number; spent: number }[] = []
    async function record(step: string, outcome: string) {
      rows.push({ step, outcome, ...(await balance()) })
    }
    await record('A 预留 70', await reserve('A', 70))
    await record('B 尝试预留 40', await reserve('B', 40))
    await record('A 用量未知', await uncertain('A'))
    await record('B 再试 40', await reserve('B', 40))
    await record('A 迟到用量 45', await settle('A', 'r1', 45))
    await record('A 同回执重放', await settle('A', 'r1', 45))
    await record('A 同号改用量', await settle('A', 'r1', 46))
    await record('B 重新预留', await reserve('B', 40))
    await record('B 跨任务复用回执', await settle('B', 'r1', 30))
    await record('B 用量 30', await settle('B', 'r2', 30))
    assert.deepEqual(await balance(), { free: 25, held: 0, spent: 75 })
    return rows
  })
  const audit = await database('9.33', async (db) => {
    const events = (
      await db.query<{
        id: string
        event: string
        delta_free: number
        delta_held: number
        delta_spent: number
      }>('SELECT * FROM usage_events ORDER BY seq')
    ).rows
    const total = events.reduce(
      (n, e) => ({
        free: n.free + e.delta_free,
        held: n.held + e.delta_held,
        spent: n.spent + e.delta_spent,
      }),
      { free: 100, held: 0, spent: 0 },
    )
    const balance = await ledger(db).balance()
    assert.deepEqual(total, balance)
    assert.equal(events.filter((e) => e.event === 'settle').length, 2)
    return { balance, events, total }
  })
  console.table(replay)
  console.table(audit.events)
  report('9.33', { sequentialSimulation: true, replay, ...audit })
}
