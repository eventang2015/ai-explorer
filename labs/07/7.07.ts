import { PGlite } from '@electric-sql/pglite'
import { mkdir, mkdtemp } from 'node:fs/promises'
import { join } from 'node:path'
import { deepStrictEqual } from 'node:assert'
import { save } from '../shared/report.ts'
export default async function run() {
  await mkdir('runs', { recursive: true })
  const dir = await mkdtemp(join('runs', 'checkpoint-'))
  const db = new PGlite(dir)
  const before = { execution: 'T-1', request: 'E-1', store: '甲店', version: 1, checkpoint: '待审批' }
  try {
    await db.exec(
      'CREATE TABLE steps(execution text PRIMARY KEY,request text,store text,version int,checkpoint text)',
    )
    await db.query('INSERT INTO steps VALUES ($1,$2,$3,$4,$5)', Object.values(before))
  } finally {
    await db.close()
  }
  const restored = new PGlite(dir)
  try {
    const after = (await restored.query('SELECT * FROM steps WHERE execution=$1', [before.execution]))
      .rows[0]
    deepStrictEqual(after, before)
    console.table([before, after])
    await save('7.07', { dir, before, after })
  } finally {
    await restored.close()
  }
}
