import test from 'node:test'
import assert from 'node:assert/strict'
import { chat, localEndpoint, type Message } from './model.ts'
import { stream } from './stream.ts'
import { baseline, grade } from '../01/baseline.ts'
import { evidenceVerdict } from '../01/1.16.ts'
import { cases, inspect, practice, route } from '../02/orders.ts'
import { rates, extract } from '../02/batch.ts'
import { replayRepairs } from '../02/2.12.ts'
import { replayFailures, ending, prefix } from '../02/2.13.ts'
import { selection } from '../02/2.15.ts'
import { History, account, other, type Entry } from '../03/store.ts'
import { fit, verifyScope } from '../03/context.ts'
import { memoryDemo } from '../03/memory.ts'
import { raceDemo } from '../03/3.14.ts'
import { script } from '../03/script.ts'

const question: Message[] = [{ role: 'user', content: '音箱摔坏了。' }]

test('默认禁止外发，云端选修只接受主动选取的两个固定样本', () => {
  const before = process.env.AI_BASE_URL
  try {
    process.env.AI_BASE_URL = 'https://example.org/v1'
    assert.throws(() => localEndpoint(), /回环/)
    process.env.AI_BASE_URL = 'http://localhost@example.org/v1'
    assert.throws(() => localEndpoint(), /回环/)
    const config = { AI_SEND_SAMPLE: 'YES', AI_CLOUD_KEY: 'test',
      AI_CLOUD_BASE_URL: 'https://example.org/v1', AI_CLOUD_MODEL: 'example' }
    assert.equal(selection(config), null)
    assert.equal(selection({ ...config, AI_PUBLIC_SAMPLE: '任意内容' }), null)
    assert.equal(selection({ ...config, AI_SEND_SAMPLE: '', AI_PUBLIC_SAMPLE: 'A' }), null)
    assert.equal(selection({ ...config, AI_PUBLIC_SAMPLE: 'B' })?.input, '订单 AX9876，请退款。')
  } finally {
    if (before === undefined) delete process.env.AI_BASE_URL
    else process.env.AI_BASE_URL = before
  }
})

test('空输入、错别名、未给结束原因均拒绝', async () => {
  await assert.rejects(chat([]), /本轮问题/)
  for (const row of [
    { model: 'different-model', choices: [{ message: { content: 'x' }, finish_reason: 'stop' }] },
    { model: localEndpoint().model, choices: [{ message: { content: 'x' } }] },
  ]) {
    await assert.rejects(chat(question, { transport: async () => Response.json(row) }), SyntaxError)
  }
})

test('冻结基线分组，区分标点、无证据断言、答复截断', () => {
  const categories = new Set(baseline.map(t => t.category))
  assert.equal(categories.size, 6)
  for (const group of categories) assert.equal(baseline.filter(t => t.category === group).length, 5)
  assert.equal(grade(baseline[12], { text: '资料不足。', finish: 'stop' }), '格式错误')
  assert.equal(grade(baseline[12], { text: '3', finish: 'stop' }), '缺少证据')
  assert.equal(grade(baseline[0], { text: '换货', finish: 'length' }), '格式错误')
  assert.equal(evidenceVerdict('3', false), '无依据断言')
  assert.equal(evidenceVerdict('3', true), '有据回答')
})

function chunks(data: Uint8Array[]): typeof fetch {
  return async () => new Response(new ReadableStream({
    start(controller) {
      for (const bytes of data) controller.enqueue(bytes)
      controller.close()
    },
  }))
}

test('UTF-8、CRLF、多行 data 的任意单点切分均不重不漏', async () => {
  const sse = (': keepalive\n\n' + prefix.replace('[{', '[\ndata: {') + ending).replaceAll('\n', '\r\n')
  const bytes = new TextEncoder().encode(sse)
  for (let i = 0; i <= bytes.length; i++) {
    const result = await stream(question, { transport: chunks([bytes.slice(0, i), bytes.slice(i)]) })
    assert.equal(result.text, '请提供订单号')
    assert.equal(result.status, 'complete')
    assert.ok(result.released && result.firstMs !== null)
  }
})

test('主动取消释放读取器，已排在同一块中的下一事件也不处理', async () => {
  const controller = new AbortController()
  const result = await stream(question, { signal: controller.signal, onText: () => controller.abort(),
    transport: async () => new Response(prefix + ending) })
  assert.equal(result.status, 'cancelled')
  assert.equal(result.text, '请提供')
  assert.ok(result.released && !result.done)
})

test('流式异常回放，收尾标记和结束原因必须齐全', async () => {
  const rows = await replayFailures()
  assert.deepEqual(rows.map(row => row.status), ['timeout', 'disconnected', 'unavailable', 'complete'])
  assert.equal(rows[3].text, '请提供订单号')
  for (const [body, expected] of [
    [ending.split('data: [DONE]')[0], 'disconnected'],
    [prefix + 'data: [DONE]\n\n', 'invalid'],
    [prefix + ending.replace('stop', 'length'), 'truncated'],
    ['data: {\n\n', 'invalid'],
  ]) assert.equal((await stream(question, { transport: async () => new Response(body) })).status, expected)
})

test('提取语料与提示练习不重叠。边界号码、重复号码与空值按规则核对', () => {
  assert.equal(new Set([...cases, ...practice].map(t => t.input)).size, 36)
  for (const test of cases) assert.equal(inspect(JSON.stringify(test.expected), test.input).issue, null, test.input)
  assert.equal(route(inspect('{"intent":"退款","orderId":null}', '退钱')), '请提供订单号')
  assert.equal(route(inspect('{"intent":"待确认","orderId":null}', '音箱')), '先澄清诉求')
  assert.equal(route(inspect('{"intent":"退款","orderId":"AX1222"}', 'AX12223')), '拦截并转人工')
  assert.equal(inspect('{"intent":"退款","orderId":null,"extra":1}', '退钱').fields, null)
})

test('不能用重试猜测缺失字段，截断或无法解析的输出仍计入分母', async () => {
  const [fixed, fence, bad, fake, unsafe] = await replayRepairs()
  assert.equal(fixed.attempts.length, 2)
  assert.equal(fence.attempts.length, 1)
  assert.equal(fence.first.parsed, false)
  assert.equal(fence.final.parsed, true)
  assert.equal(bad.next, '拦截并转人工')
  assert.equal(fake.next, '拦截并转人工')
  assert.match(unsafe.next, /人工/)
  const result = await extract(cases[0].input, async () => ({
    model: '模拟', finish: 'length', text: JSON.stringify(cases[0].expected), usage: null, elapsedMs: 0,
  }))
  assert.equal(result.attempts.length, 2)
  const scores = rates([{ ...cases[0], ...result, model: '模拟' }], 'final')
  assert.deepEqual(scores.missingOnly, { count: 0, total: 1, rate: 0 })
})

test('预算边界，刚好容纳 1952 + 96，超出则移除完整问答，不丢系统与当前提问', async () => {
  assert.equal(script.length, 20)
  const history: Entry[] = [
    { role: 'user', id: 1, turn: 1, content: '订单 AX1234' },
    { role: 'assistant', id: 2, turn: 1, content: '已记录' },
    { role: 'user', id: 3, turn: 2, content: '要拍什么？' },
  ]
  const pref = { version: 0, channel: null }
  assert.ok((await fit(history, pref, null, false, async () => 1952)).fits)
  assert.equal((await fit(history, pref, null, false, async () => 1953)).fits, false)
  const result = await fit(history, pref, null, true, async messages => messages.length > 2 ? 1953 : 32)
  assert.deepEqual(result.kept, [history[2]])
  assert.equal(result.messages[0].role, 'system')
  assert.equal((await fit(history, pref, null, true, async () => 2049)).fits, false)
  await assert.rejects(fit([history[1], ...history], pref, null, true, async () => 2049), /不完整/)
})

test('用户、会话和轮次联合过滤，跨账号摘要与迟到摘要均不能写入', () => {
  const db = new History()
  try {
    const own = db.add(account, 1, 'user', 'AX1234')
    const foreign = db.add(other, 1, 'user', 'AX9909')
    db.add({ user: 'A', room: '其他' }, 1, 'user', '其他会话')
    db.add(account, 2, 'user', '第二轮')
    assert.deepEqual(db.history(account, 1).map(row => row.content), ['AX1234'])
    assert.throws(() => db.remember(account, 'x', [foreign], 0), /来源/)
    db.confirm('A', '邮件', 0, true)
    assert.throws(() => db.remember(account, 'x', [own], 0), /迟到/)
    assert.throws(() => verifyScope(account, db.preference('A'), db.history(other, 1)), /另一位/)
  } finally {
    db.close()
  }
})

test('确认、变更、撤回后新旧会话和缓存不注入无效偏好', () => {
  const data = memoryDemo()
  assert.equal(data.withoutConfirmation.pref.channel, null)
  assert.equal(data.confirmed.pref.channel, '短信')
  assert.doesNotMatch(JSON.stringify(data.confirmed.messages), /AX1234/)
  assert.equal(data.updated.summary, null)
  assert.equal(data.updated.pref.channel, '邮件')
  assert.equal(data.cacheAfterDelete, 0)
  assert.ok(data.warm.summary)
  assert.deepEqual({ ...data.fresh.pref }, { version: 3, channel: null })
  assert.doesNotMatch(JSON.stringify([data.fresh, data.deleted]), /短信|邮件/)
})

test('旧写入最后返回，不覆盖较新偏好，回复仍按原始轮次排列', async () => {
  const result = await raceDemo()
  assert.deepEqual(result.completion, [2, 1])
  assert.deepEqual(result.history.map(r => r.turn), [1, 1, 2, 2])
  assert.equal(result.late.accepted, false)
  assert.equal(result.final.channel, '邮件')
})
