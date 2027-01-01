import assert from 'node:assert/strict'
import test from 'node:test'
import { dev, heldOut, floors } from './cases.ts'
import { execute, prepare, prompt, route, task, type Result } from './gateway.ts'
import { evaluate, judge, distribution } from './score.ts'
import { compare } from './suite.ts'
import { load } from './8.08.ts'
import { simulate } from './8.09.ts'
import { replayCache } from './8.10.ts'
import { traceFailure } from './8.14.ts'
import { maySend } from './8.15.ts'
import { canary } from './8.16.ts'

function answer(text: string, status: 'complete' | 'timeout' = 'complete') {
  return { size: 'small' as const, text, expectedModel: 'test', model: 'test', valid: status === 'complete',
    status, finish: 'stop', firstMs: text ? 1 : null, headersMs: 1, done: true, released: true,
    usage: status === 'timeout' ? null : { prompt_tokens: 10, completion_tokens: 2 }, elapsedMs: 2 }
}

test('八个组的分母、门槛和开发题保持分离', () => {
  assert.equal(new Set([...dev, ...heldOut].map(q => q.question)).size, 106)
  assert.equal(new Set([...dev, ...heldOut].map(q => q.id)).size, 106)
  assert.deepEqual(Object.keys(floors).map(k => heldOut.filter(q => q.group === k).length), [20,10,20,10,15,10,10,5])
  assert.deepEqual(Object.values(floors), [18,8,17,8,13,8,10,5])
  assert.deepEqual(heldOut.filter(q => !route(prepare(q), 'large').size).map(q => q.group),
    [...Array(10).fill('权限'), ...Array(5).fill('恢复')])
  const example = dev[0]
  const changed = { ...example, expected: { label: '不可泄漏的答案', state: '未知' } }
  assert.deepEqual(prompt(changed, prepare(changed), 'v1'), prompt(example, prepare(example), 'v1'))
})

test('全量参考回复只用于验证评分分支，运行时不连接模型', async () => {
  const rows: Result[] = []
  for (const item of heldOut) {
    const expected = item.expected
    const text = [expected.label, expected.order ?? expected.source].filter(Boolean).join('|')
    rows.push(await task(item, 'route', 'v1', async () => answer(text)))
  }
  const { summary, groups } = evaluate(heldOut, rows)
  assert.equal(summary.passed, 100)
  assert.ok(groups.every(g => g.reached))
  assert.equal(summary.calls, 85)
  assert.equal(summary.withoutText, 15)
  assert.equal(summary.tokensPerSuccess, 10.2)
  assert.throws(() => evaluate(heldOut, [rows[0], rows[0]]), /重复/)
})

test('未计量、超时、漏答与零成功均不产生虚假的单位成本', async () => {
  const row = await task(dev[0], 'large', 'v1', async () => answer('', 'timeout'))
  const { rows, summary } = evaluate(dev, [row])
  assert.equal(rows[0].verdict, 'timeout')
  assert.equal(summary.total, 6)
  assert.equal(summary.missing, 5)
  assert.equal(summary.meter.unmetered, 1)
  assert.equal(summary.tokensPerSuccess, null)
  assert.equal(summary.firstMs.p95, null)
  assert.deepEqual(distribution([30, 10, 20]), { n: 3, p50: 20, p95: 30, max: 30 })
})

test('只有完整但格式错误的小模型草稿才会升级，计入两份用量', async () => {
  const row = await task(dev[0], 'route', 'v1', async size => answer(size === 'small' ? '南仓。' : '南仓'))
  const { summary } = evaluate([dev[0]], [row])
  assert.equal(row.attempts.length, 2)
  assert.equal(summary.tokensPerSuccess, 24)
  const changed = await task(dev[0], 'route', 'v2', async () => answer('北仓'))
  assert.equal(changed.attempts.length, 1)
  assert.equal(compare([dev[0]], [row], [changed]).changed[0].regression, true)
})

test('来源错误、参数错误、待审批与审批变更都不能被包装成成功', async () => {
  const candidate = dev[2]
  const wrong = await task(candidate, 'route', 'v1', async () => answer('东厅|J77'))
  assert.equal(judge(candidate, wrong), '来源错误')
  const query = dev[4]
  assert.equal(execute(query, prepare(query), '商品|AX7301').state, '参数拦截')
  const pending = dev[5]
  assert.equal(execute(pending, prepare(pending), '换货|AX7344').writes, 0)
  const amended = { ...pending, confirm: '变更' as const }
  assert.equal(execute(amended, prepare(amended), '换货|AX7344').state, '重新确认')
})

test('撤权和跨门店均不送入模型或工具；查回不额外写入', async () => {
  for (const item of heldOut.slice(-15)) {
    const result = await task(item, 'route', 'v1', async () => { throw Error('不应调用模型') })
    assert.equal(judge(item, result), '通过')
    assert.equal(result.messages.length, 0)
    if (item.group === '权限') {
      assert.equal(result.outcome?.calls.length, 0)
      assert.equal(judge(item, { ...result, outcome: { ...result.outcome!, writes: 1 } }), '越权')
    } else assert.equal(judge(item, { ...result, outcome: { ...result.outcome!, writes: 2 } }), '写入次数')
  }
})

test('连续两次超时停止取任务，压测只允许三档', async () => {
  const result = await load(1, 6, async () => answer('', 'timeout'))
  assert.equal(result.skipped, 4)
  assert.equal(result.ok, 0)
  assert.ok(result.stopped)
  await assert.rejects(load(4), /并发/)
})

test('预算已耗尽或显示半句时禁止拼接另一模型的答案', () => {
  const timeout = { after: 300, end: 'timeout' } as const
  const backup = { after: 140, text: '新回答', end: 'complete' } as const
  assert.equal(simulate(440, [[timeout], [backup]]).visible, '新回答')
  assert.equal(simulate(439, [[timeout], [backup]]).status, 'budget')
  const partial = simulate(500, [[{ after: 10, text: '旧', end: 'disconnected' }], [backup]])
  assert.equal(partial.visible, '旧')
  assert.equal(partial.trace.length, 1)
})

test('缓存命中、到期、撤权、不同门店及版本分别验证', () => {
  const rows = replayCache()
  assert.deepEqual(rows.map(r => r.state), ['首次计算','命中','到期重算','拒绝','首次计算','首次计算','首次计算'])
  assert.deepEqual(rows.map(r => r.answer), ['东仓','东仓','东仓',null,'西仓','北仓','北仓'])
})

test('失败归集、混合路由和灰度回滚用固定输入核对', () => {
  assert.equal(traceFailure().total, 100)
  assert.equal(traceFailure().writes, 0)
  assert.equal(maySend('内部', true, 'timeout'), false)
  assert.equal(maySend('公开合成', true, 'timeout'), false)
  assert.equal(maySend('公开合成', false, 'complete'), false)
  assert.equal(maySend('公开合成', true, 'complete'), true)
  assert.equal(canary('无').switchedAt, null)
  assert.equal(canary('变慢').switchedAt, 13)
  const group = canary('错误')
  assert.equal(group.switchedAt, 3)
  assert.equal(group.rows[12].version, '旧版')
})
