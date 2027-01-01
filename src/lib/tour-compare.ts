import { assemble, full, initial, type Piece } from './assembly.ts'
import { photos } from './store-terms.ts'
export const removable = {
  mcp: 'MCP',
  agent: 'Agent',
  skill: '手册',
  tool: '查单工具',
  rag: '制度检索',
}
export function compareTour(removed: Piece[]) {
  const setup = { ...full }
  for (const part of removed) setup[part] = false
  const order = assemble(setup, { ...initial, task: 'repeat' })
  const policy = assemble(setup, { ...initial, task: 'photos' })
  const receipt = order.context.some((item) => item.includes('已有申请 R7'))
  const rule = policy.context.some((item) => item.includes(photos.id))
  const lines = [
    receipt ? '申请 R7 处理中。' : '申请进度待核实。',
    rule ? photos.id + ' ' + photos.fact : '缺少材料条款，先向门店核实。',
  ]
  const answer = setup.skill ? '进度 · ' + lines[0] + ' 材料 · ' + lines[1] : lines.join('')
  const steps = [...order.steps, ...policy.steps]
  return {
    transport: !setup.tool
      ? '没有查单工具'
      : steps.some((s) => s.label === 'MCP')
        ? '通过 MCP 接入'
        : '本地函数直连',
    chooser: order.dynamic ? '助手根据回信选路' : '预设的固定分支',
    format: setup.skill ? '按手册分栏' : '普通表述',
    counts:
      '查单 ' +
      order.reads +
      ' 次 · 查制度 ' +
      Number(rule) +
      ' 次 · 建单 ' +
      (order.writes + policy.writes) +
      ' 次',
    facts: Number(receipt) + Number(rule),
    answer,
  }
}
