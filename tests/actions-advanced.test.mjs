import test from 'node:test'
import assert from 'node:assert/strict'
import {
  JSONRPCMessageSchema,
  InitializeRequestSchema,
  InitializeResultSchema,
  InitializedNotificationSchema,
  ListToolsRequestSchema,
  ListToolsResultSchema,
  CallToolRequestSchema,
  CallToolResultSchema,
} from '@modelcontextprotocol/sdk/types.js'
import { messages } from '../src/lib/protocol-demo.ts'
import { assemble, initial, minimal } from '../src/lib/assembly.ts'
import { workflow, simulate } from '../src/lib/action-loop.ts'
import { compareTour, removable } from '../src/lib/tour-compare.ts'
import {
  modules,
  rights,
  sequence,
  inspectRenewal,
  renew,
  resumeRenewal,
  remedies,
} from '../src/lib/renewal.ts'

test('七条示例逐项通过项目 MCP SDK 消息结构核验，工具清单不含单号', () => {
  const schemas = [
    InitializeRequestSchema,
    InitializeResultSchema,
    InitializedNotificationSchema,
    ListToolsRequestSchema,
    ListToolsResultSchema,
    CallToolRequestSchema,
    CallToolResultSchema,
  ]
  assert.equal(messages.length, schemas.length)
  for (const [i, [, , , msg]] of messages.entries()) {
    JSONRPCMessageSchema.parse(msg)
    schemas[i].parse(msg.result ?? msg)
  }
  const wire = messages.map((row) => row[3])
  assert.deepEqual(
    wire.map((m) => m.id),
    [1, 1, undefined, 2, 2, 3, 3],
  )
  assert.doesNotMatch(JSON.stringify(wire.slice(0, 5)), /AX1234/)
  assert.equal(wire[5].params.name, wire[4].result.tools[0].name)
  assert.equal(wire[5].params.arguments.orderId, 'AX1234')
  assert.match(wire[6].result.content[0].text, /已签收/)
  assert.equal(
    wire[6].result.content[0].text,
    assemble({ ...minimal, tool: true, mcp: true }, { ...initial, task: 'order' }).result,
  )
})

test('固定分支在新情况暂停，人为选路也要先有回执，不能照用旧条款', () => {
  assert.equal(simulate('已有申请', ['直接提交']).observations[0].includes('R7'), false)
  assert.deepEqual(workflow('已有申请').choices, ['查订单', '沿用原申请'])
  for (const scenario of ['型号不符', '未知回执']) {
    const fixed = workflow(scenario)
    assert.deepEqual(fixed.choices, ['查订单'])
    assert.equal(fixed.next, null)
    assert.equal(fixed.done, false)
    const bad = simulate(scenario, ['查订单', '查制度', '请顾客确认'])
    assert.equal(bad.done, false)
    assert.equal(bad.exhausted, true)
    assert.equal(simulate(scenario, ['查订单', '转人工核实']).done, true)
  }
})
test('全部 32 种拆装，只有拿掉查单工具或制度检索才损失相应证据', () => {
  for (let mask = 0; mask < 32; mask++) {
    const absent = Object.keys(removable).filter((_, i) => mask & (1 << i))
    const run = compareTour(absent)
    assert.equal(run.facts, 2 - Number(absent.includes('rag')) - Number(absent.includes('tool')))
    assert.equal(run.answer.includes('外箱面单'), !absent.includes('rag'))
    assert.equal(run.answer.includes('R7'), !absent.includes('tool'))
    assert.equal(run.format === '普通表述', absent.includes('skill'))
    assert.equal(run.chooser === '预设的固定分支', absent.includes('agent'))
    if (!absent.includes('tool'))
      assert.equal(run.transport === '本地函数直连', absent.includes('mcp'))
    assert.match(run.counts, /建单 0 次/)
  }
})
const permute = (items) =>
  items.length === 0
    ? [[]]
    : items.flatMap((x) => permute(items.filter((y) => x !== y)).map((rest) => [x, ...rest]))
test('图书馆 12288 套权限、组件和流程组合，仅合规的完整安排能恢复回执', () => {
  let variants = 0,
    wins = 0
  for (const order of permute(sequence)) {
    for (let m = 0; m < 64; m++)
      for (let r = 0; r < 8; r++) {
        const design = {
          sequence: order,
          modules: modules.filter((_, i) => m & (1 << i)),
          rights: rights.filter((_, i) => r & (1 << i)),
        }
        const allowed = inspectRenewal(design).every((c) => c.ok)
        const passed = allowed && resumeRenewal(design, '按原号查回执').ok
        variants++
        if (!passed) continue
        wins++
        assert.deepEqual(order, ['核对借阅', '判断资格', '等待确认', '提交续借'])
        assert.deepEqual(design.rights, ['读本人借阅', '提交本人续借'])
        assert.deepEqual(design.modules, ['馆藏查询', '回执恢复', '续借规则', '确认与续借'])
        const lost = renew(design, '本人首次续借', true)
        assert.ok(lost.path.indexOf('发送前保存请求号 N4') < lost.path.indexOf('提交续借'))
        assert.equal(lost.checkpoint, lost.ledger[0].request)
        assert.equal(lost.days, 7)
        assert.equal(lost.changed, 1)
        assert.deepEqual(
          remedies.map((c) => resumeRenewal(design, c).ok),
          [false, true, false],
        )
      }
  }
  assert.equal(variants, 12288)
  assert.equal(wins, 1)
})
