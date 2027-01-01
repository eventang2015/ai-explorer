import { Queue, Worker } from 'bullmq'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { checkpoint, accept, inspect } from '../07/crash.ts'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { save } from '../shared/report.ts'
export default async function run() {
  if (process.env.EXPLORER_QUEUE !== '1') {
    console.log('预览 · 只连接回环端口 16389 的练习 Redis，见 labs/09/README.md。尚未投递。')
    return
  }
  const connection = {
    host: '127.0.0.1',
    port: 16389,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
  }
  const name = 'speaker-' + randomUUID()
  const queue = new Queue(name, { connection })
  let worker: Worker | undefined
  mkdirSync('runs', { recursive: true })
  const dir = mkdtempSync(join('runs', 'queue-'))
  checkpoint(dir, 'after')
  try {
    const job = await queue.add('exchange', { key: 'E-after' })
    const child = spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./queue-worker.ts', import.meta.url)), name, dir],
      { timeout: 15000 },
    )
    assert.equal(child.status, 73)
    const first = inspect(dir, 'after')
    const events: string[] = []
    worker = new Worker(
      name,
      async (j) => {
        events.push('接管 ' + j.id)
        accept(dir, j.data.key)
        return j.id
      },
      {
        connection: { ...connection, maxRetriesPerRequest: null },
        lockDuration: 2000,
        stalledInterval: 1000,
      },
    )
    worker.on('stalled', (id) => events.push('停滞 ' + id))
    await once(worker, 'completed', { signal: AbortSignal.timeout(18000) })
    const last = inspect(dir, 'after', true)
    assert.equal(first.count, 1)
    assert.equal(last.count, 1)
    assert.equal(await job.getState(), 'completed')
    console.log({ first, events, last })
    await save('9.42', { first, events, last })
    await worker.close()
    await queue.obliterate()
  } finally {
    await worker?.close()
    await queue.close()
  }
}
