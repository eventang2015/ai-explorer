// Node.js 24+, two local llama.cpp servers. See labs/shared/README.md.
// Only the fixed synthetic receipt below is sent to the loopback interface.
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const sentences = [
  '换货换货',
  '换货退款',
  'Return the speaker.',
  '1234567890',
  '！？……',
  '📦🎵',
  'const id = 42',
  'S10 音箱，订单 AX1234',
  '换货申请已经提交',
  '换货申请需要照片',
]
const receipt = '顾客小林问「新音箱什么时候到？」回执写着「换货申请 R7，待审批」。'
const requests = [
  '帮我处理，语气友好。',
  '给小林写一句回复。仅根据这张单据回答，不要保证具体哪天送到。',
  '用一句中文回复小林。只依据回执，说明申请号和当前审批进度。没有配送信息就说明暂时无法确定送达时间，不要承诺日期。',
]
const samples = []
for (const [port, model] of [
  [18080, 'desk-0.5b'],
  [18081, 'desk-1.5b'],
]) {
  async function call(path, body) {
    const res = await fetch('http://127.0.0.1:' + port + path, {
      redirect: 'error',
      signal: AbortSignal.timeout(90000),
      ...(body
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }
        : {}),
    })
    assert.ok(res.ok, path + ' ' + res.status)
    return res.json()
  }
  const props = await call('/props')
  assert.equal(props.model_alias, model)
  if (port === 18080) {
    const pieces = []
    for (const text of sentences) {
      const { tokens } = await call('/tokenize', {
        content: text,
        add_special: false,
        with_pieces: true,
      })
      const ids = tokens.map((t) => t.id)
      const slices = tokens.map(({ piece }) =>
        typeof piece === 'string' ? piece : '字节 ' + piece.join(' '),
      )
      assert.equal(Buffer.concat(tokens.map((t) => Buffer.from(t.piece))).toString('utf8'), text)
      assert.ok(ids.length && ids.every(Number.isInteger))
      pieces.push({ text, ids, slices })
    }
    await writeFile(
      new URL('../src/data/primer-tokens.json', import.meta.url),
      JSON.stringify(pieces, null, 2) + '\n',
    )
  }
  if (process.argv.includes('--tokens-only')) break
  const replies = []
  for (const request of requests) {
    const data = await call('/v1/chat/completions', {
      model,
      temperature: 0,
      max_tokens: 128,
      seed: 42,
      messages: [{ role: 'user', content: receipt + '\n' + request }],
    })
    assert.equal(data.model, model)
    const item = data.choices[0]
    assert.ok(item.message.content.trim())
    replies.push({ text: item.message.content, finish: item.finish_reason })
    console.log(model, request, item.message.content)
  }
  samples.push({ model, build: props.build_info, replies })
}
if (!process.argv.includes('--tokens-only'))
  await writeFile(
    new URL('../src/data/primer-replies.json', import.meta.url),
    JSON.stringify({ receipt, requests, samples }, null, 2) + '\n',
  )
