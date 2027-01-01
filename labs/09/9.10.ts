import { createServer } from 'node:http'
import { once } from 'node:events'
import { stream } from '../shared/stream.ts'
import { save } from '../shared/report.ts'
import { strict as assert } from 'node:assert'
export default async function run() {
  const ctrl = new AbortController(),
    start = performance.now(),
    trace: { event: string; ms: number }[] = []
  const mark = (event: string) => trace.push({ event, ms: Math.round(performance.now() - start) })
  const finished = Promise.withResolvers<Awaited<ReturnType<typeof stream>>>()
  const server = createServer(async (_, res) => {
    res.on('close', () => {
      if (!res.writableEnded) {
        mark('网关发现客户端断开')
        ctrl.abort()
      }
    })
    res.writeHead(200, { 'Content-Type': 'text/plain;charset=utf-8' })
    const result = await stream(
      [{ role: 'user', content: '请分十步详细说明如何为破损的音箱办理换货。' }],
      {
        signal: ctrl.signal,
        maxTokens: 320,
        onText: (t) => {
          if (!res.destroyed) res.write(t)
        },
      },
    )
    mark('上游读取结束')
    res.end()
    finished.resolve(result)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const addr = server.address()
  if (!addr || typeof addr === 'string') throw Error('端口不可用')
  try {
    const res = await fetch('http://127.0.0.1:' + addr.port, { signal: AbortSignal.timeout(125000) })
    const reader = res.body!.getReader()
    const { value } = await reader.read()
    mark('客户端收到首块，主动断开')
    await reader.cancel()
    const result = await finished.promise
    const row = {
      trace,
      firstBytes: value?.length,
      status: result.status,
      released: result.released,
      partial: result.status !== 'complete' && !!value?.length,
      serverCompute: '未观测',
    }
    console.log(row)
    await save('9.10', row)
    assert.ok(
      row.partial && result.released && ctrl.signal.aborted && result.status === 'cancelled',
      '取消没有赶在生成结束前生效，请核对服务与轨迹',
    )
  } finally {
    server.close()
    server.closeAllConnections()
  }
}
