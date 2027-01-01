import {
  assess,
  completed,
  missionKeys,
  missions,
  permissionLabel,
  type Draft,
  type Piece,
  type Portfolio,
  type Mission,
} from './assembly.ts'

export const labels: Record<Piece, string> = {
  llm: 'LLM 组织回答',
  rag: 'RAG 查制度',
  tool: '工具 查单与提交',
  workflow: '工作流 核对确认',
  harness: '运行保障 超时恢复',
  memory: '记忆 找回单号',
  mcp: 'MCP 接入服务',
  skill: '手册 指导草拟',
  agent: 'Agent 动态选路',
}
const layers: [string, Piece[]][] = [
  ['组织回答', ['llm', 'skill']],
  ['调度步骤', ['workflow', 'agent']],
  ['取证与办理', ['memory', 'rag', 'tool', 'mcp']],
  ['运行保障', ['harness']],
]
export function architecture(draft: Draft) {
  return layers.map(([title, keys]) => {
    const active = keys.filter((k) => draft.parts.includes(k)).map((k) => labels[k].split(' ')[0])
    return { title, detail: active.join(' + ') || '未配置', on: active.length > 0 }
  })
}
export function tradeoff(id: Mission, draft: Draft) {
  const { parts } = draft
  if (parts.includes('agent') && !(parts.includes('harness') && parts.includes('llm')))
    return '缺少模型或运行保障，动态选路不会启动，仍占一个组件名额。'
  if (parts.includes('mcp'))
    return parts.includes('tool')
      ? '接入协议便于多个系统复用工具。只接一个本地函数时可省一点。'
      : '这里的接入协议只连接业务工具。没有工具，它就用不上。'
  if (parts.includes('memory'))
    return '本题提供了明确单号或不需要单号。删去记忆可以少接触一份个人资料。'
  if (id === 'order' && parts.includes('llm'))
    return '模型能润色查单回信，但原始回执已经够用。删去它可省一点。'
  if (parts.includes('agent'))
    return '动态选路更灵活，也要限制循环。这里固定工作流能处理所有已知分支。'
  if (parts.includes('skill')) return '手册能统一草稿格式，也要跟着制度更新。本题不强制固定格式。'
  if (id === 'policy')
    return '咨询公开条款时，接入订单系统只会多接触个人资料。把两点预算留给检索和组织回答。'
  if (id === 'order')
    return '保留原始回执，顾客能核对单号与状态。省下的预算不必花完，提交权限也可以关闭。'
  return '允许提交后，一次误操作可能新建一张申请。确认关卡管住首次写入，原号核对管住中断后的重试。'
}
// Drawing inputs are labels from the fixed catalog. No free-form content enters the downloaded SVG.
export function diagram(id: Mission, draft: Draft) {
  const rows = architecture(draft)
    .map(
      ({ title, detail }, i) =>
        '<g transform="translate(32 ' +
        (94 + 78 * i) +
        ')"><rect width="576" height="58" rx="12" fill="#edf2ff"/><text x="16" y="36">' +
        title +
        '</text><text x="554" y="36" text-anchor="end" fill="#3041cc">' +
        detail +
        '</text></g>',
    )
    .join('')
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="490" viewBox="0 0 640 490" font-size="19" font-family="sans-serif" fill="#172545"><title>' +
    missions[id].title +
    ' · 助手架构图</title><rect width="640" height="490" fill="#fff"/><text x="32" y="46" font-size="26">' +
    missions[id].title +
    ' · 助手架构图</text><text x="32" y="76">权限 · ' +
    permissionLabel(draft) +
    '　预算 · ' +
    draft.parts.length +
    ' / ' +
    missions[id].budget +
    '</text><path d="M320 105 V370" stroke="#3041cc" stroke-width="3"/>' +
    rows +
    '<text x="32" y="445">AI 探索者 · 教学模拟 · 按职责分层</text></svg>'
  )
}
export function report(project: Portfolio) {
  const passed = completed(project.drafts)
  return [
    'AI 探索者 · 售后助手验收报告',
    '浏览器教学模拟，三套独立样例。通过 ' + passed.length + ' / 3。',
    ...missionKeys.flatMap((id) => {
      const d = project.drafts[id]
      return [
        '',
        missions[id].title +
          ' · ' +
          (!d.tested ? '未检查' : passed.includes(id) ? '已通过' : '待调整'),
        missions[id].goal,
        '组件 · ' + (d.parts.map((k) => labels[k]).join('、') || '无'),
        '权限 · ' + permissionLabel(d),
        '预算 · ' + d.parts.length + ' / ' + missions[id].budget,
        '取舍 · ' + tradeoff(id, d),
        ...(d.reason ? ['我的理由 · ' + d.reason] : []),
        ...(d.tested
          ? assess(id, d).map((c) => (c.pass ? '通过' : '待调整') + ' · ' + c.name + '　' + c.trace)
          : []),
      ]
    }),
    '',
    '不访问实际订单，未验证生产服务的可靠性。',
  ].join('\n')
}
