import { messages } from '../02/2.05.ts'
import { save } from '../shared/report.ts'
import { call, limits } from './gateway.ts'

export async function load(concurrency: number, count = 6, invoke = call) {
  const submitted = performance.now()
  let cursor = 0
  let timeouts = 0
  let stopped = false
  const rows: { id: number, queuedMs: number, totalMs: number, result: Awaited<ReturnType<typeof call>> }[] = []
  async function worker() {
    while (!stopped && cursor < count) {
      const id = ++cursor
      const queuedMs = Math.round(performance.now() - submitted)
      const result = await invoke('small', messages, undefined, 30_000)
      const totalMs = Math.round(performance.now() - submitted)
      rows.push({ id, queuedMs, totalMs, result })
      timeouts = result.status === 'timeout' ? timeouts + 1 : 0
      if (timeouts >= 2 || result.status === 'unavailable') stopped = true
    }
  }
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 3) throw Error('实验并发范围为 1–3。')
  await Promise.all(Array.from({ length: concurrency }, worker))
  const elapsedMs = performance.now() - submitted
  const ok = rows.filter(r => r.result.valid).length
  return {
    concurrency, count, rows, stopped, skipped: count - rows.length, elapsedMs, ok,
    throughput: 1000 * ok / elapsedMs,
    meanQueueMs: rows.reduce((n, r) => n + r.queuedMs, 0) / rows.length,
  }
}

export default async function run() {
  const batches = []
  for (const concurrency of [1, 2, 3]) {
    const batch = await load(concurrency)
    batches.push(batch)
    console.log({ concurrency, ok: batch.ok, throughput: batch.throughput, meanQueueMs: batch.meanQueueMs })
    if (batch.stopped) break
  }
  await save('8.08', { messages, limits: { ...limits, timeoutMs: 30_000 }, batches,
    note: '每档同时提交 6 条到 Node 队列。排队只计取任务前的等待，吞吐按完整回复数每秒计算。' })
}
