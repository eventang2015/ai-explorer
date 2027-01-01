import { createServer } from 'node:http'
import { setTimeout as wait } from 'node:timers/promises'
import { once } from 'node:events'
import { events } from '../shared/stream.ts'
import { save } from '../shared/report.ts'
import { strict as assert } from 'node:assert'
export default async function run() {
  let active = 0,
    peak = 0
  const server = createServer(async (_, res) => {
    active++
    peak = Math.max(peak, active)
    res.writeHead(200, { 'Content-Type': 'text/event-stream' })
    try {
      for (let i = 1; i <= 6; i++) {
        await wait(30)
        res.write('data: ' + i + '\n\n')
      }
    } finally {
      active--
      res.end()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const addr = server.address()
  if (!addr || typeof addr === 'string') throw Error('端口不可用')
  const rows = []
  try {
    for (const count of [1, 8, 24]) {
      peak = 0
      const before = process.memoryUsage().rss
      const first = await Promise.all(
        Array.from({ length: count }, async () => {
          const t = performance.now()
          const resp = await fetch('http://127.0.0.1:' + addr.port, {
            signal: AbortSignal.timeout(10000),
          })
          const reader = resp.body!.getReader()
          let ms = 0,
            n = 0
          try {
            for await (const value of events(reader)) {
              if (++n === 1) ms = performance.now() - t
              assert.equal(value, String(n))
            }
          } finally {
            reader.releaseLock()
          }
          assert.equal(n, 6)
          return Math.round(ms)
        }),
      )
      rows.push({
        count,
        peak,
        first,
        slowestMs: Math.max(...first),
        rssBefore: before,
        rssAfter: process.memoryUsage().rss,
      })
    }
  } finally {
    server.close()
    server.closeAllConnections()
  }
  console.table(rows)
  await save('9.09', { rows })
}
