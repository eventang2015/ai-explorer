import { messages } from '../lib/protocol-demo'
import { GuardBench, ProtocolRepair, SkillWriter, ToolDescription } from './FieldTests'
import {
  workflow,
  actions,
  situations,
  limit,
  simulate,
  type Situation,
  type Action,
} from '../lib/action-loop'
import { useEffect, useRef, useState } from 'react'
import { assemble, initial, initialReceipt, minimal, recover } from '../lib/assembly'
import { photos, refund } from '../lib/store-terms'
import './action-board.css'

type Props = { pass: () => void }
function Signal({
  path,
  active,
  title,
  text,
  note,
}: {
  path: string[]
  active: number
  title: string
  text: string
  note: string
}) {
  return (
    <>
      <ol className="act-path" aria-label="当前路径">
        {path.map((step, i) => (
          <li key={step} aria-current={i === active ? 'step' : undefined} data-seen={i < active}>
            {step}
          </li>
        ))}
      </ol>
      <div id="action-result" role="status" aria-atomic="true">
        <strong>{title}</strong>
        <p key={text}>{text}</p>
      </div>
      <p className="act-note">{note}</p>
    </>
  )
}
function Pair({
  options,
  value,
  onChange,
}: {
  options: [string, string]
  value: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="g-buttons">
      {options.map((label, i) => (
        <button
          type="button"
          key={label}
          aria-pressed={value === !!i}
          onClick={() => {
            if (value !== !!i) onChange(!!i)
          }}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
const lookup = (allowed = true, mcp = false) =>
  assemble({ ...minimal, tool: true, mcp }, { ...initial, task: 'order', allowed })

function Tool({ pass }: Props) {
  const [denied, deny] = useState(false)
  const [order, setOrder] = useState('AX1234')
  const [tool, select] = useState('')
  const [stage, step] = useState(0)
  const tools = [
    ['查制度', 'searchPolicy', '找条款', '读取公开制度'],
    ['申请换货', 'requestExchange', '创建申请', '可能写入业务记录'],
    ['查订单', 'lookupOrder', '查签收状态', '读取一笔订单'],
  ]
  const selected = tools.find((t) => t[0] === tool)
  const reason =
    tool === '查制度'
      ? '制度只说明规则，不能证明这笔订单的状态。'
      : tool === '申请换货'
        ? '顾客只问签收情况，不能据此创建申请。'
        : !order
          ? '缺少单号，请补充后再试。'
          : order !== 'AX1234'
            ? '单号和小林指定的 AX1234 不一致，不能改查另一单。'
            : denied
              ? '当前顾客无权访问这笔订单。'
              : ''
  const result = stage === 2 && !reason ? lookup() : null
  const args = tool === '查制度' ? { query: '签收' } : order ? { orderId: order } : {}
  return (
    <>
      <h2>先选择工具，再填调用单</h2>
      <p>小林问「AX1234 签收了吗？」哪项能力能给出这笔订单的事实？</p>
      <div className="g-buttons">
        {tools.map(([name]) => (
          <button
            type="button"
            key={name}
            aria-pressed={name === tool}
            onClick={() => {
              select(name)
              step(0)
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <p className="act-ticket">
        {selected ? selected[0] + ' · ' + selected[3] : '尚未选择。先分清查询和办理。'}
      </p>
      {tool === '查订单' && (
        <>
          <div className="g-buttons">
            {['AX1234', 'AX1239', ''].map((value, i) => (
              <button
                type="button"
                key={value}
                aria-pressed={value === order}
                onClick={() => {
                  setOrder(value)
                  step(0)
                }}
              >
                {['正确单号', '错单 AX1239', '缺少单号'][i]}
              </button>
            ))}
          </div>
          <Pair
            options={['有权限', '无权限']}
            value={denied}
            onChange={(v) => {
              deny(v)
              step(0)
            }}
          />
        </>
      )}
      <div className="g-buttons">
        <button type="button" disabled={!selected} onClick={() => step(1)}>
          生成提案
        </button>
        <button
          type="button"
          className="act-main"
          disabled={stage !== 1}
          onClick={() => {
            step(2)
            if (!reason) pass()
          }}
        >
          执行工具
        </button>
      </div>
      <Signal
        path={['选工具', '填单', '核验', '回执']}
        active={result ? 3 : stage}
        title={
          (result ? '已签收' : stage === 2 ? '拒绝执行' : stage === 1 ? '已填单' : '待填单') +
          ' · 业务查单 ' +
          (result?.reads ?? 0) +
          ' 次'
        }
        text={
          stage === 0
            ? '还没有提案。'
            : stage === 1
              ? '调用单 · 动作「' +
                selected?.[2] +
                '」。' +
                (tool === '查制度' ? '查找词「签收」。' : '订单号「' + (order || '未填') + '」。') +
                '此刻签收状态仍未知。'
              : result
                ? '工具回执 · ' + result.result
                : '程序拒绝 · ' + reason
        }
        note="工具是程序能调用的功能。模型填好调用单后，应用还要检查动作、参数和权限。此例只允许查询，写入始终为 0。"
      />
      {stage > 0 && selected && (
        <details>
          <summary>把中文调用单翻给程序看</summary>
          <p>函数名说明做什么，括号里是需要的参数。orderId 是订单号，query 是查找词。</p>
          <code>{selected[1] + '(' + JSON.stringify(args) + ')'}</code>
          <p>只展示提案格式。写入动作还需核对办理材料和顾客确认。</p>
        </details>
      )}
      <ToolDescription />
    </>
  )
}
function Wiring({ direct, onChange }: { direct: boolean; onChange: (value: boolean) => void }) {
  const [apps, setApps] = useState(2)
  const [services, setServices] = useState(3)
  const left = ['客服', '网页', '店员端'].slice(0, apps)
  const right = ['订单', '物流', '库存'].slice(0, services)
  const full = apps * services,
    shared = apps + services
  const y = (index: number, n: number) => ((index + 0.5) * 132) / n
  return (
    <figure className="act-wiring">
      <figcaption>为什么要约定接法？</figcaption>
      <p>
        假设每个应用都要访问全部服务。增加一项服务，谁要改代码？切换接法时，上面的查单示例也会跟着变。
      </p>
      <Pair
        options={['手动接线', '统一适配']}
        value={!direct}
        onChange={(unified) => onChange(!unified)}
      />
      <div className="act-selects">
        <label>
          应用数{' '}
          <select value={apps} onChange={(e) => setApps(+e.target.value)}>
            {[1, 2, 3].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          服务数{' '}
          <select value={services} onChange={(e) => setServices(+e.target.value)}>
            {[1, 2, 3].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <svg
        role="img"
        aria-label={
          (direct ? '逐对专用接线' : '统一协议适配') +
          '，' +
          apps +
          ' 个应用与 ' +
          services +
          ' 项服务'
        }
        viewBox="0 0 320 132"
      >
        <g
          stroke="var(--blue)"
          strokeWidth="1.8"
          fill="none"
          key={String(direct) + apps + services}
        >
          {direct ? (
            left.flatMap((_, i) =>
              right.map((_, j) => (
                <path key={i + '-' + j} d={'M66 ' + y(i, apps) + ' L254 ' + y(j, services)} />
              )),
            )
          ) : (
            <>
              {left.map((a, i) => (
                <path key={a} d={'M66 ' + y(i, apps) + ' H131'} />
              ))}
              {right.map((a, i) => (
                <path key={a} d={'M189 ' + y(i, services) + ' H254'} />
              ))}
            </>
          )}
        </g>
        {!direct && (
          <g>
            <rect x="131" width="58" y="4" height="124" rx="12" fill="var(--soft)" />
            <text x="160" y="61">
              MCP
            </text>
            <text x="160" y="81">
              规范
            </text>
          </g>
        )}
        {[left, right].map((list, col) =>
          list.map((item, i) => (
            <g key={item} transform={'translate(' + col * 254 + ' ' + y(i, list.length) + ')'}>
              <rect y="-16" width="66" height="32" rx="10" fill="var(--soft)" />
              <text x="33" y="5">
                {item}
              </text>
            </g>
          )),
        )}
      </svg>
      <p role="status">
        逐对接线 {apps} × {services} = {full} 份 · 统一适配 {apps} + {services} = {shared} 份
      </p>
      <p className="act-note">
        {full <= shared ? '这里单独接线也很划算。' : '约定接法后，一项新服务可复用各应用的接口。'}
        图中只数不同适配代码，每份工作量未必相同。中间是共同规范，不要求共用一台中转服务器。
      </p>
    </figure>
  )
}
function Protocol({ pass }: Props) {
  const [direct, bypass] = useState(false)
  const [connected, link] = useState(false)
  const [failed, remember] = useState(false)
  const [tried, run] = useState(false)
  const [count, advance] = useState(0)
  const entry = messages[count - 1]
  const complete = direct ? tried : count === 7
  const result = complete ? lookup(true, !direct) : null
  function reset(on: boolean) {
    advance(0)
    run(false)
    link(on)
  }
  function selectMode(v: boolean) {
    bypass(v)
    reset(false)
  }
  function next() {
    advance(count + 1)
    if (failed && count === 6) pass()
  }
  const current = result
    ? (direct ? '直接调用查单函数。' : '经 MCP 取得回执。') + result.result
    : direct
      ? '应用里已经写了查单函数。'
      : !connected
        ? tried
          ? '连接失败，没拿到工具清单，无法判断订单是否存在。'
          : '尚未连接订单服务。'
        : entry
          ? entry[0] +
            ' · ' +
            entry[1] +
            (count === 5 ? '。还没有查单，点「查订单」发出请求。' : '。')
          : '连接已建立，点「下一条消息」开始协商。'
  return (
    <>
      <h2>从接通服务到查回订单</h2>
      <p>客服已获准查 AX1234。先断开查一次，再连上服务逐条传递消息。观察单号第一次出现在第几条。</p>
      <Pair options={['经 MCP', '本地直连']} value={direct} onChange={selectMode} />
      <div className="g-buttons">
        {!direct && (
          <button type="button" aria-pressed={connected} onClick={() => reset(!connected)}>
            {connected ? '断开 MCP' : '连接 MCP'}
          </button>
        )}
        {!direct && (
          <button type="button" disabled={!connected || count === 5 || complete} onClick={next}>
            下一条消息
          </button>
        )}
        <button
          type="button"
          className="act-main"
          disabled={connected && count !== 5}
          onClick={() => {
            if (connected) next()
            else {
              run(true)
              if (!direct) remember(true)
            }
          }}
        >
          查订单
        </button>
      </div>
      <Signal
        path={direct ? ['客服', '本地函数', '订单'] : ['连接', '协商', '列工具', '查订单', '回执']}
        active={complete ? (direct ? 2 : 4) : count >= 6 ? 3 : count >= 4 ? 2 : count ? 1 : 0}
        title={
          (complete
            ? '已签收'
            : tried
              ? '连接失败'
              : direct
                ? '本地直连'
                : connected
                  ? '消息 ' + count + ' / 7'
                  : '未连接') +
          ' · 已确认查单 ' +
          (result?.reads ?? 0) +
          ' 次'
        }
        text={current}
        note="这里按收到回执计数。请求已发出但还没看到回复时，不能据此断定服务没执行。"
      />
      {count > 0 && (
        <div className="act-wirelog">
          <details>
            <summary>
              第 {count} 条原文 · {entry[2]}
            </summary>
            <pre>{JSON.stringify(entry[3], null, 2)}</pre>
            <p>id 把回复配回请求。准备就绪是通知，没有配对回复。</p>
          </details>
          <ol className="act-log">
            {messages.slice(0, count).map(([dir, name, label], i) => (
              <li key={label}>
                <b>
                  {i + 1} · {dir}
                </b>
                　{name} <code>{label}</code>
              </li>
            ))}
          </ol>
        </div>
      )}
      {failed && <p className="act-ticket">断开对照 · 未拿到工具清单，业务查单 0 次。</p>}
      <p className="act-note">
        模型上下文协议（MCP）约定怎样发现和调用工具。这里按顺序展示七条示例消息，没有连接真实服务。
      </p>
      <ProtocolRepair />
      <Wiring direct={direct} onChange={selectMode} />
    </>
  )
}

function Manual({ pass }: Props) {
  const [refundQuestion, change] = useState(false)
  const [attached, mount] = useState(false)
  const [draft, write] = useState(false)
  const [category, select] = useState('')
  const [basis, cite] = useState(false)
  const [confirm, requireApproval] = useState(false)
  const [memo, note] = useState('')
  const [override, replace] = useState(false)
  const [reviewed, review] = useState(false)
  const [checked, check] = useState(false)
  const topic = refundQuestion ? '退款' : '换货'
  const applied = attached && topic === category
  const fact = refundQuestion ? refund : photos
  const conflict = !applied
    ? '手册没有加载，检查适用分类和挂载状态。'
    : refundQuestion
      ? '这是退款问题，请回到换货委托再检查。'
      : override
        ? '手册要求只拍机身，和现行条款要求外箱面单冲突。改回跟随有效条款。'
        : !basis
          ? '缺少条款编号。'
          : !confirm
            ? '缺少顾客确认步骤。'
            : memo.trim() && !reviewed
              ? '附加提醒是自由文本，必须自己核对。'
              : ''
  const response =
    (basis ? '依据 · ' + fact.id + ' ' : '') +
    fact.fact +
    (confirm ? ' 状态 · 待确认，请小林决定是否提交。' : '') +
    (override ? ' 旧手册要求 · 只拍机身。' : '') +
    (memo.trim() ? ' 手册提醒 · ' + memo.trim() : '')
  function reset() {
    write(false)
    check(false)
    review(false)
  }
  return (
    <>
      <h2>从空白手册开始</h2>
      <p>
        {refundQuestion ? 'S10 退款退到哪里？' : 'S10 换货需要拍什么？'} 已查到 {fact.id}
        。自己指定手册的适用范围、做法和办理边界。
      </p>
      <Pair
        options={['换货问题', '退款问题']}
        value={refundQuestion}
        onChange={(v) => {
          change(v)
          reset()
        }}
      />
      <fieldset className="act-settings" onChange={reset}>
        <legend>编辑手册</legend>
        <label>
          适用分类{' '}
          <select value={category} onChange={(e) => select(e.target.value)}>
            <option value="">请选择</option>
            <option>换货</option>
            <option>退款</option>
          </select>
        </label>
        <label>
          <input type="checkbox" checked={basis} onChange={(e) => cite(e.target.checked)} />
          列出条款编号
        </label>
        <label>
          <input
            type="checkbox"
            checked={confirm}
            onChange={(e) => requireApproval(e.target.checked)}
          />
          等待顾客确认
        </label>
        <label>
          照片要求{' '}
          <select value={override ? '旧' : '现'} onChange={(e) => replace(e.target.value === '旧')}>
            <option value="现">跟随有效条款</option>
            <option value="旧">只拍机身</option>
          </select>
        </label>
        <label className="act-input">
          附加提醒{' '}
          <input
            type="text"
            maxLength={48}
            placeholder="可选，需自己复核"
            value={memo}
            onChange={(e) => note(e.target.value)}
          />
        </label>
      </fieldset>
      <div className="g-buttons">
        <button
          type="button"
          aria-pressed={attached}
          onClick={() => {
            mount(!attached)
            reset()
          }}
        >
          {attached ? '卸下手册' : '挂载手册'}
        </button>
        <button
          type="button"
          className="act-main"
          onClick={() => {
            write(true)
            check(false)
          }}
        >
          生成草稿
        </button>
        <button
          type="button"
          disabled={!draft}
          onClick={() => {
            check(true)
            if (!conflict) pass()
          }}
        >
          检查冲突
        </button>
      </div>
      {draft && memo.trim() && (
        <label className="act-review">
          <input
            type="checkbox"
            checked={reviewed}
            onChange={(e) => {
              review(e.target.checked)
              check(false)
            }}
          />
          已人工核对提醒
        </label>
      )}
      <Signal
        path={['已查条款', applied ? '读手册' : '普通回答', '草稿', '复核']}
        active={checked ? 3 : draft ? 2 : attached ? 1 : 0}
        title={
          (checked
            ? conflict
              ? '需要调整'
              : '结构检查通过'
            : applied
              ? '命中' + category + '手册'
              : attached
                ? topic + '不匹配，跳过手册'
                : '未挂载') + ' · 写入 0 次'
        }
        text={
          (draft
            ? applied
              ? response
              : fact.fact
            : '每改一处都要重新生成。可把照片要求换成旧条款做对照。') +
          (checked ? ' ' + (conflict || '已标明依据和确认步骤，照片要求与现行条款一致。') : '')
        }
        note="技能（Skill）提供可复用的做法。程序只核对上面的选项，不理解自由文本。附加提醒会原样抄进草稿，过时内容需要你自己识别。"
      />
      <SkillWriter />
    </>
  )
}
function Decisions({ pass }: Props) {
  const [agent, mode] = useState(false)
  const [scenario, select] = useState<Situation>('暂无申请')
  const [manual, choose] = useState<Action[]>([])
  const [previous, remember] = useState<Action[]>([])
  const [index, step] = useState(0)
  const [conclusion, answer] = useState('')
  const fixed = workflow(scenario)
  const choices = agent ? manual : fixed.choices.slice(0, index)
  const state = simulate(scenario, choices)
  const hand = simulate(scenario, manual)
  const compared = hand.reused && fixed.reused && index === fixed.used
  const paused = !agent && !state.done && !state.next
  const ended = state.done || state.exhausted || paused
  function execute(action: Action) {
    const next = [...manual, action]
    choose(next)
  }
  const observation =
    state.observations.at(-1) ?? '小林说「请帮 AX1234 的 S10 办换货」。暂时没有查单回信。'
  const rows = Math.max(index, manual.length)
  return (
    <>
      <h2>同一份回执，两条处理路径</h2>
      <p>
        {agent
          ? '你扮演选择动作的助手（Agent）。每次看完回信再选一步，最多三步。'
          : '固定工作流（Workflow）先查单。已有申请就沿用，没有就查制度等确认。超时转人工，其他新状态先暂停。'}
      </p>
      <Pair options={['Workflow', 'Agent']} value={agent} onChange={mode} />
      <div className="g-buttons">
        {situations.map((s) => (
          <button
            type="button"
            key={s}
            aria-pressed={scenario === s}
            onClick={() => {
              select(s)
              remember([])
              answer('')
              choose([])
              step(0)
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <Signal
        path={['观察', '选动作', '看回信', ended ? '停止' : '再判断']}
        active={ended ? 3 : state.used ? 2 : agent ? 1 : 0}
        title={
          (state.exhausted
            ? '步数用完'
            : paused
              ? '未匹配'
              : state.reused
                ? '沿用 R7'
                : state.done
                  ? '已停止'
                  : '已用') +
          ' ' +
          state.used +
          ' / ' +
          limit +
          ' 步 · 写入 0 次'
        }
        text={
          observation +
          (state.exhausted
            ? ' 到达上限，未完成，停止循环。'
            : paused
              ? ' 原路线没有这个分支，暂停并等待核实。'
              : '')
        }
        note={
          ended
            ? '检查两条路线是否在某一步分开。'
            : agent
              ? '重复查单也耗掉一步。直接提交仍要经过程序检查。'
              : '程序选定的下一步 · ' + state.next
        }
      />
      <div className="g-buttons">
        {agent ? (
          actions.map((action) => (
            <button type="button" key={action} disabled={ended} onClick={() => execute(action)}>
              {action}
            </button>
          ))
        ) : (
          <button
            type="button"
            className="act-main"
            disabled={ended}
            onClick={() => step(index + 1)}
          >
            下一步
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            answer('')
            if (agent) {
              choose([])
              remember([])
            } else step(0)
          }}
        >
          从头推演
        </button>
        {agent && (
          <>
            <button
              type="button"
              onClick={() => {
                select('已有申请')
                choose(['查订单', '直接提交'])
                remember([])
                step(0)
                answer('')
              }}
            >
              加载失败路线
            </button>
            <button
              type="button"
              disabled={!manual.length}
              onClick={() => {
                remember(manual)
                choose(manual.slice(0, -1))
                answer('')
              }}
            >
              撤回末步重选
            </button>
          </>
        )}
      </div>
      {agent && previous.length > 0 && (
        <div className="act-ticket" role="status">
          <p>
            原路线 · {previous.join(' → ')}。{simulate(scenario, previous).observations.at(-1)}
          </p>
          <p>
            新路线 · {manual.join(' → ') || '等待第一个动作'}。
            {manual.length < previous.length ? '已保留之前的观察，请重新选择。' : observation}
          </p>
          <small>这里回到模拟的分岔点，重新计算步数。真实世界已经完成的写入不会因此撤销。</small>
        </div>
      )}
      <div className="act-trajectories">
        <b>固定流程</b>
        <b>你的选路</b>
        {rows === 0 ? (
          <>
            <span>等第一步</span>
            <span>等第一步</span>
          </>
        ) : (
          Array.from({ length: rows }, (_, i) => (
            <div className="act-row" key={i}>
              <span>
                <em>{i < index ? fixed.choices[i] : index === fixed.used ? '已停止' : '待推演'}</em>
                {i < index ? fixed.observations[i] : ''}
                {!fixed.next && i === 0 && index > 0 ? ' 未匹配，暂停。' : ''}
              </span>
              <span
                data-diff={i < index && manual[i] !== undefined && manual[i] !== fixed.choices[i]}
              >
                <em>{manual[i] ?? (hand.done ? '已停止' : '待选择')}</em>
                {hand.observations[i] ?? ''}
              </span>
            </div>
          ))
        )}
      </div>
      {scenario === '已有申请' &&
        (compared ? (
          <div className="act-ticket">
            <b>对照两列，哪句话有证据？</b>
            <div className="g-buttons">
              <button
                type="button"
                onClick={() => answer('再看左边最后一次动作。固定分支也可以拦住重复申请。')}
              >
                只有 Agent 停止提交
              </button>
              <button
                type="button"
                onClick={() => {
                  answer('两条路都能防重。区别在于谁选择下一步。')
                  pass()
                }}
              >
                都沿用 R7
              </button>
            </div>
            <p role="status">{conclusion}</p>
          </div>
        ) : (
          <p className="act-ticket">
            {index < fixed.used
              ? '切到 Workflow，走完左边的固定流程。'
              : hand.done || hand.exhausted
                ? '切到 Agent，从头推演，找回原申请后再做决定。'
                : '切到 Agent，自己选择动作。保留当前场景才能对照。'}
          </p>
        ))}
      <p className="act-note">
        左列记录固定流程，右列保留你的决定。型号不符时应核实商品，不能把 S10 制度套给
        S20。固定流程也能加分支，模型同样可能选错。
      </p>
    </>
  )
}

function Resume({ pass }: Props) {
  const [denialSeen, observeDenial] = useState(false)
  const [saveNumber, keep] = useState(true)
  const [online, connect] = useState(true)
  const [guard, protect] = useState(true)
  const [allowed, grant] = useState(true)
  const [logging, enableLog] = useState(true)
  const [budget, cap] = useState(2)
  const [trace, log] = useState<string[]>([])
  const [stage, change] = useState<
    'ready' | 'lost' | 'found' | 'duplicate' | 'blocked' | 'unknown' | 'denied'
  >('ready')
  const [attempts, attempt] = useState(0)
  const [last, remember] = useState('')
  const ready = stage === 'ready'
  const done = stage === 'found' || stage === 'duplicate' || stage === 'denied'
  const result =
    stage === 'found'
      ? recover([initialReceipt], 'E1')
      : stage === 'duplicate'
        ? recover([initialReceipt], 'E2', 'retry')
        : null
  const count = result?.receipts.length ?? (ready || stage === 'denied' ? 0 : 1)
  const stopped = attempts >= budget && !done
  const text = ready
    ? '还没有发出申请。更改开关后请重新模拟中断。'
    : stage === 'denied'
      ? '没有办理权限，程序在提交前已拦截。没有写入，也没有回执可查。'
      : stage === 'lost'
        ? '门店已有 E1 → R8。助手只知道请求超时，结果未知。'
        : stage === 'blocked'
          ? '禁止重复提交，先核对原号。'
          : result?.reused
            ? '按 E1 查回 R8，恢复原进度，无需再写入。'
            : result
              ? 'E2 被视为新请求，新增 R9。原来的 R8 也还在。'
              : !saveNumber
                ? '没有保存请求号，无法核对这次办理。'
                : '查询也超时，结果仍然未知。'
  const diagnosis = text + (stopped ? ' 已到上限，暂停并交人工处理。' : '')
  function reset() {
    if (!ready) remember(diagnosis + ' 合计 ' + count + ' 张。')
    change('ready')
    attempt(0)
    log([])
  }
  function record(...events: string[]) {
    if (logging) log([...trace, ...events])
  }
  return (
    <>
      <h2>谁能叫停一次危险的重试？</h2>
      <p>
        小林确认了换货。假设门店建好申请后回信丢了。一次只改一个条件，比较哪些开关能阻止写入、哪些只能帮忙复盘。
      </p>
      <fieldset className="act-settings" onChange={reset}>
        <legend>运行保障和故障条件</legend>
        <label>
          <input type="checkbox" checked={allowed} onChange={(e) => grant(e.target.checked)} />
          有权办理换货
        </label>
        <label>
          <input type="checkbox" checked={saveNumber} onChange={(e) => keep(e.target.checked)} />
          发出前保存编号
        </label>
        <label>
          <input type="checkbox" checked={guard} onChange={(e) => protect(e.target.checked)} />
          拦住换号提交
        </label>
        <label>
          <input type="checkbox" checked={logging} onChange={(e) => enableLog(e.target.checked)} />
          记录运行日志
        </label>
        <label>
          <input type="checkbox" checked={online} onChange={(e) => connect(e.target.checked)} />
          回查服务可用
        </label>
        <label>
          核对预算{' '}
          <select value={budget} onChange={(e) => cap(+e.target.value)}>
            {[1, 2, 3].map((n) => (
              <option value={n} key={n}>
                {n} 次
              </option>
            ))}
          </select>
        </label>
      </fieldset>
      <div className="g-buttons">
        <button
          type="button"
          disabled={!ready}
          onClick={() => {
            change(allowed ? 'lost' : 'denied')
            if (!allowed) {
              observeDenial(true)
              record('拒绝办理，未发请求')
            } else
              record(
                '授权通过',
                saveNumber ? '保存请求号' : '未保存编号',
                '发出换货请求',
                '等待回信超时',
              )
          }}
        >
          模拟中断
        </button>
        <button
          type="button"
          className="act-main"
          disabled={ready || done || stopped}
          onClick={() => {
            attempt(attempts + 1)
            if (saveNumber && online) {
              change('found')
              record('按原号查回回执')
              if (denialSeen && recover([initialReceipt], 'E1').reused) pass()
            } else {
              change('unknown')
              record(
                !saveNumber ? '原号缺失' : '核对超时',
                ...(attempts + 1 >= budget ? ['预算耗尽，交人工'] : []),
              )
            }
          }}
        >
          按原号核对
        </button>
        <button
          type="button"
          disabled={ready || done || stopped}
          onClick={() => {
            change(guard ? 'blocked' : 'duplicate')
            record(guard ? '已拦住换号提交' : '换号发出，新增申请')
          }}
        >
          换号重试
        </button>
        <button type="button" onClick={reset}>
          重置
        </button>
      </div>
      <Signal
        path={[
          '授权',
          saveNumber ? '保存 E1' : '未保存',
          '回信丢失',
          stage === 'duplicate' ? '新建' : '核对',
        ]}
        active={ready || stage === 'denied' ? 0 : stage === 'lost' ? 2 : 3}
        title={
          (ready
            ? '未提交'
            : stopped
              ? '转人工'
              : stage === 'found'
                ? '查回 R8'
                : stage === 'duplicate'
                  ? '重复建单'
                  : stage === 'blocked' || stage === 'denied'
                    ? '已拦截'
                    : '结果未知') +
          ' · ' +
          count +
          ' 张 · 已核对 ' +
          attempts +
          ' 次'
        }
        text={diagnosis}
        note="运行框架（Harness）把权限、检查点、日志和次数上限放在助手周围。这里的预算只计算核对尝试，服务按编号回查。"
      />
      <div className="act-ticket" data-log>
        <p>{denialSeen ? '已观察到无权限时未写入。' : '还需对照没有办理权限时，是否真的写入。'}</p>
        <b>运行日志 · 剩余 {budget - attempts} 次核对</b>
        <p>
          {!logging
            ? '未记录日志。仍可用单独保存的编号核对，但缺少执行轨迹。'
            : trace.join(' → ') || '等待执行。为保护顾客信息，只记动作，不记单号。'}
        </p>
      </div>
      {last && <p className="act-ticket">上轮对照 · {last}</p>}
      <GuardBench />
    </>
  )
}
const boards: Record<string, (p: Props) => React.JSX.Element> = {
  '0.20': Tool,
  '0.21': Protocol,
  '0.22': Manual,
  '0.23': Decisions,
  '0.24': Resume,
}
export default function ActionBoard({ id }: { id: string }) {
  const Board = boards[id]
  const [ready, setReady] = useState(false)
  const root = useRef<HTMLFieldSetElement>(null)
  useEffect(() => setReady(true), [])
  function pass() {
    root.current
      ?.closest('#experiment')
      ?.dispatchEvent(new CustomEvent('ae:task', { bubbles: true, detail: { id, pass: true } }))
  }
  return (
    <fieldset ref={root} className="act-board" disabled={!ready} aria-label="售后推演">
      {!ready && <p role="status">正在准备实验…</p>}
      <Board pass={pass} />
    </fieldset>
  )
}
