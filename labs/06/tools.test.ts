import test from 'node:test'
import assert from 'node:assert/strict'
import { registry, query } from './registry.ts'
import { loop } from './loop.ts'
import { session, invoke } from './mcp.ts'
test('门店、参数、确认和申请编号共同约束写入', async () => {
  const r = registry('A')
  for (const input of [query('order', 'AX9909'), query('unlisted'), query('shipping', 'no')])
    assert.ok('error' in (await r.perform(input)))
  const req = { name: 'request', args: { orderId: 'AX1234', action: '换货', requestId: 'R0001' } }
  assert.ok('error' in (await r.perform(req)))
  r.confirm(req)
  const change = { ...req, args: { ...req.args, action: '退款' } }
  assert.ok('error' in (await r.perform(change)))
  assert.equal(r.count(), 0)
  assert.deepEqual(await r.perform(req), { receipt: 'R0001', replayed: false })
  assert.deepEqual(await r.perform(req), { receipt: 'R0001', replayed: true })
  assert.ok('error' in (await r.perform(change)))
  assert.equal(r.count(), 1)
})
test('重复循环与预算分别停止', async () => {
  const repeat = await loop(async (i) => query(i % 2 ? 'shipping' : 'order'))
  assert.equal(repeat.stop, '重复动作')
  assert.equal(repeat.trace.length, 2)
  assert.equal((await loop(async () => query('order'), 1)).stop, '达到上限')
  assert.equal((await loop(async () => null)).stop, '需追问')
})
test('真实 SDK 的内存通道发现与调用', async () => {
  await session(async (c) => {
    assert.equal((await c.listTools()).tools.length, 2)
    assert.equal((await invoke(c, 'order', { orderId: 'AX1234' })).value, '音箱S10')
    assert.ok((await invoke(c, 'order', {})).error)
  })
})
