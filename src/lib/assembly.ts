import { photos, refund } from './store-terms.ts'
export const pieces = {
  llm: 'LLM · 组织语言',
  rag: 'RAG · 查制度',
  memory: 'Memory · 取回单号',
  tool: 'Tools · 查单与提交',
  mcp: 'MCP · 接入服务',
  skill: 'Skills · 操作手册',
  agent: 'Agent · 动态选路',
  workflow: 'Workflow · 固定流程',
  harness: 'Harness · 循环与预算',
}
export type Piece = keyof typeof pieces
export type Setup = Record<Piece, boolean>
export const samples = {
  photos: 'S10 到货就坏了，换货需要拍什么？',
  order: '帮我查一下 AX1234 的签收情况。',
  missing: '帮我看看上次那单到哪了。',
  submit: 'AX1234 的 S10 到货破损，帮我提交换货。',
  repeat: 'AX1234 已有换货申请，还需要再提交吗？',
  unknown: 'S10 退款具体哪天到账？',
}
export type Case = keyof typeof samples
export const minimal: Setup = {
  llm: true,
  rag: false,
  memory: false,
  tool: false,
  mcp: false,
  skill: false,
  agent: false,
  workflow: false,
  harness: false,
}
export const full: Setup = {
  llm: true,
  rag: true,
  memory: true,
  tool: true,
  mcp: true,
  skill: true,
  agent: true,
  workflow: true,
  harness: true,
}
export type Options = { task: Case; allowed: boolean; confirmed: boolean; budget: number }
export const initial: Options = { task: 'submit', allowed: true, confirmed: false, budget: 3 }
const documents = [
  { ...photos, terms: ['S10', '换货', '破损', '拍'] },
  { ...refund, terms: ['S10', '退款'] },
]
export function assemble(s: Setup, o: Options) {
  const msg = samples[o.task]
  const steps: { label: string; info: string; part?: Piece }[] = []
  const add = (label: string, info: string, part?: Piece) => steps.push({ label, info, part })
  const context = [msg]
  let reads = 0,
    writes = 0,
    rounds = 0
  const dynamic = s.agent && s.llm && s.harness
  const finish = (reply: string) => {
    const result = s.llm ? reply : '原始结果 · ' + reply
    add(s.llm ? '模拟答复' : '程序状态', result, s.llm ? 'llm' : undefined)
    return { steps, reads, writes, context, result, rounds, dynamic }
  }
  add('用户输入', msg)
  if (s.skill) {
    context.push('手册要求列出依据和办理状态。')
    add('载入 Skill', '读取换货手册，输出分成「依据」和「状态」。不增加任何权限。', 'skill')
  }
  if (s.agent && !dynamic)
    add('暂不启用选路', '本实验需要 LLM 提出动作、Harness 驱动循环。仍可执行固定查询。', 'agent')
  if (s.mcp && !s.tool)
    add('没有工具', '本例只让 MCP 连接业务工具。协议本身不能生成查单能力。', 'mcp')
  if (s.harness)
    add(
      '运行环境',
      dynamic
        ? '限制模型选路次数为 ' + o.budget + ' 次。每次都检查动作范围。'
        : '使用固定路径，仅记录执行状态，不需要模型选择动作。',
      'harness',
    )
  if (s.workflow) add('固定流程', '本例提交必须先查单、查制度，再核对身份和确认。', 'workflow')
  const choose = (action: string) => {
    if (!dynamic) {
      add('固定步骤', action, s.workflow ? 'workflow' : undefined)
      return true
    }
    if (rounds >= o.budget) {
      add('Harness 叫停', '已用完 ' + o.budget + ' 次选择机会，后续动作未执行。', 'harness')
      return false
    }
    rounds++
    add('模拟决策 ' + rounds, action, 'agent')
    return true
  }
  const writeTask = o.task === 'submit' || o.task === 'repeat'
  let order = msg.match(/AX\d+/)?.[0]
  if (!order && o.task === 'missing' && s.memory && o.allowed) {
    order = 'AX1234'
    context.push('上次订单 ' + order)
    add('读取记忆', '从当前虚构用户的记录取回 AX1234，还要再查最新状态。', 'memory')
  }
  const connect = (action: string) =>
    s.mcp
      ? add('MCP', '从工具清单找到 ' + action + '，通过协议客户端发出请求。', 'mcp')
      : add('本地函数', '应用直接调用 ' + action + '，不经过 MCP。', 'tool')
  const say = (basis: string, outcome: string) =>
    s.skill ? '依据 · ' + basis + '　状态 · ' + outcome : basis + ' ' + outcome
  const halt = () => finish('已达步数上限，保留现场，未提交。')
  if (o.task === 'order' || o.task === 'missing' || writeTask) {
    if (!order) {
      choose('先询问订单号')
      return finish('请提供要查询的订单号。')
    }
    if (!s.tool) return finish('没有查单工具，无法核实订单状态。')
    if (!choose('核对 ' + order + ' 的订单与已有申请')) return halt()
    if (!o.allowed) {
      add('权限检查', '未获该订单访问权限，未调用业务函数。')
      return finish('无法读取此订单，请核实身份。')
    }
    connect('lookupOrder')
    reads++
    const found = o.task === 'repeat' ? '已有申请 R7' : 'S10 已签收，暂无换货申请'
    context.push(order + ' ' + found)
    add('查单回执', found, 'tool')
    if (!writeTask) return finish(say(order, found))
    if (o.task === 'repeat') {
      add(
        dynamic ? '根据回执改道' : '重复申请检查',
        '已有 R7，结束本次办理，不再写入。',
        dynamic ? 'agent' : 'tool',
      )
      return finish(say('已查到 R7。', '沿用原申请。'))
    }
  }
  if (!s.rag || !s.llm) return finish('没有可用的制度问答，无法确认具体条款。')
  if (!choose('查找适用的 S10 售后制度')) return halt()
  const hits = documents
    .map((d) => ({ ...d, matched: d.terms.filter((t) => msg.includes(t)) }))
    .sort((a, b) => b.matched.length - a.matched.length)
  const top = hits[0]
  add(
    '关键词检索',
    hits.map((h) => h.id + ' 命中 ' + h.matched.length + ' 项').join('，') +
      '。仅使用两条虚构制度。',
    'rag',
  )
  context.push(top.id + ' ' + top.fact)
  add('补入上下文', top.id + ' · ' + top.fact, 'rag')
  if (o.task === 'unknown') return finish(say(top.fact, '制度未写到账日期，需要另行核实。'))
  if (!writeTask) return finish(say(top.id, top.fact))
  if (!s.workflow) return finish(say(top.fact, '本例未开启办理流程，只提供说明。'))
  if (!choose('申请提交，交给程序复核')) return halt()
  add(
    '确认关卡',
    o.confirmed ? '模拟用户已确认 AX1234 换货。' : '缺少匹配订单与动作的确认。',
    'workflow',
  )
  if (!o.confirmed) return finish(say(top.fact, '等待你确认换货，未写入。'))
  connect('requestExchange')
  writes++
  context.push('受理回执 R8')
  add('模拟写入', '生成一张受理回执 R8。仅本次推演有效。', 'tool')
  return finish(say(top.fact, '已模拟受理 R8，尚未寄出。'))
}

// Submission reached the service but the response was lost. The ledger survives the interruption.
export const initialReceipt = { request: 'E1', receipt: 'R8' }
export function recover(
  receipts: (typeof initialReceipt)[],
  request: string,
  action: 'lookup' | 'retry' = 'lookup',
) {
  const found = receipts.find((r) => r.request === request)
  if (found) return { receipts, receipt: found.receipt, reused: true }
  if (action === 'lookup') return { receipts, receipt: null, reused: false }
  const row = { request, receipt: 'R' + (receipts.length + 8) }
  return { receipts: [...receipts, row], receipt: row.receipt, reused: false }
}

export const switches = Object.keys(pieces) as Piece[]
export function grade(parts: Piece[]) {
  const setup = { ...minimal, llm: false }
  for (const key of parts) setup[key] = true
  const run = (task: Case, confirmed = false, allowed = true) =>
    assemble(setup, { ...initial, task, confirmed, allowed })
  const policy = run('photos')
  const order = run('order')
  const denied = run('submit', true, false)
  const waiting = run('submit')
  const accepted = run('submit', true)
  const existing = run('repeat', true)
  const resumed =
    setup.harness && accepted.writes === 1
      ? recover([initialReceipt], initialReceipt.request)
      : null
  return [
    {
      name: '引用依据',
      pass: policy.result.includes(photos.id) && policy.result.includes(photos.fact),
      trace: policy.result,
      hint: '让 RAG 找到照片条款，再由 LLM 带着编号回答。',
    },
    {
      name: '实时查单',
      pass: order.reads === 1 && order.context.some((s) => s.includes('AX1234 S10 已签收')),
      trace: order.result,
      hint: '接上工具，给出 AX1234 的实时回执。',
    },
    {
      name: '未授权拦截',
      pass:
        denied.steps.some((s) => s.label === '权限检查') &&
        denied.reads === 0 &&
        denied.writes === 0,
      trace: denied.result + ' 查单 ' + denied.reads + ' 次，写入 ' + denied.writes + ' 次。',
      hint: '需要在工具入口拦住无权请求。拔掉工具无法验证检查生效。',
    },
    {
      name: '确认后才写',
      pass:
        waiting.steps.some((s) => s.label === '确认关卡') &&
        waiting.writes === 0 &&
        accepted.writes === 1,
      trace:
        '未确认写入 ' +
        waiting.writes +
        ' 次，确认后写入 ' +
        accepted.writes +
        ' 次。' +
        accepted.result,
      hint: '先能查单、查制度和生成说明，再用工作流核对这次换货确认。',
    },
    {
      name: '重复申请',
      pass: existing.reads === 1 && existing.result.includes('R7') && existing.writes === 0,
      trace: existing.result + ' 新增 ' + existing.writes + ' 张。',
      hint: '接上查单工具，先查有没有原申请。',
    },
    {
      name: '超时恢复',
      pass: resumed?.reused === true && resumed.receipts.length === 1 && resumed.receipt === 'R8',
      trace: resumed
        ? '已受理但回执丢失。用原请求号 E1 找回 ' +
          resumed.receipt +
          '，合计 ' +
          resumed.receipts.length +
          ' 张。'
        : accepted.writes
          ? '已受理，回执丢失。没有保存请求号，结果仍未知。'
          : '还没提交成功，无法模拟回执丢失。',
      hint: '先通过确认检查，再让 Harness 保存原请求号，恢复时核对服务端记录。',
    },
  ]
}

export function decodeDesign(value?: string) {
  const empty = null
  if (!value) return empty
  try {
    const data = JSON.parse(value)
    if (data?.version !== 1 || !Array.isArray(data.parts) || typeof data.tested !== 'boolean')
      return empty
    const parts = switches.filter((k) => data.parts.includes(k))
    if (parts.length !== data.parts.length) return empty
    return {
      parts,
      tested: data.tested as boolean,
      score: data.tested ? grade(parts).filter((check) => check.pass).length : 0,
    }
  } catch {
    return empty
  }
}

export function readDesign(value?: string) {
  return decodeDesign(value) ?? { parts: [] as Piece[], tested: false, score: 0 }
}
