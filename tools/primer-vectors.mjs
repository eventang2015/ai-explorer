// Reproduce the examples from lessons 16–17. Loopback llama.cpp, see labs/04.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
const queries = ['钱什么时候回来', '到货就坏了，要拍哪里？', '我能换货吗？', '退款的钱几天能到账？']
const docs = [
  '什么时候能换货',
  '退款到账时间',
  '收到破损音箱，请拍机身破损处和外箱面单。',
  '本店允许换货。',
  '本店不允许换货。',
]
const model = 'bge-small-zh-v1.5'
const list = [...queries, ...docs]
const rows = []
for (const input of list) {
  const response = await fetch('http://127.0.0.1:18082/v1/embeddings', {
    redirect: 'error',
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, input }),
    signal: AbortSignal.timeout(20000),
  })
  assert.ok(response.ok, String(response.status))
  const data = await response.json()
  assert.equal(data.model, model)
  const v = data.data[0].embedding
  assert.ok(v.length === 512 && v.every(Number.isFinite))
  const norm = Math.hypot(...v)
  assert.ok(norm > 0)
  rows.push(v.map((x) => x / norm))
}
const results = queries.map((query, i) => ({
  query,
  first: rows[i].slice(0, 4).map((v) => +v.toFixed(4)),
  scores: docs.map(
    (_, j) => +rows[i].reduce((s, x, k) => s + x * rows[queries.length + j][k], 0).toFixed(4),
  ),
}))
console.log(results)
await writeFile(
  new URL('../src/data/primer-vectors.json', import.meta.url),
  JSON.stringify({ model, docs, results }, null, 2) + '\n',
)
