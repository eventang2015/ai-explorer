import {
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
  const [stage, step] = useState(0)
  const reason = !order
    ? '缺少单号，请补充后再试。'
    : order !== 'AX1234'
      ? '单号和小林指定的 AX1234 不一致，不能擅自改查另一单。'
      : denied
        ? '当前顾客无权访问这笔订单。'
        : ''
  const result = stage === 2 && !reason ? lookup() : null
  return (
    <>
      <h2>填好查单申请，就查到了吗？</h2>
      <p>小林问「AX1234 签收了吗？」模拟助手填单，再让程序核验。试试助手看错一位数字会怎样。</p>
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
      <div className="g-buttons">
        <button type="button" onClick={() => step(1)}>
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
        path={['问题', '填单', '核验', '回执']}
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
              ? '调用单 · 动作：查签收状态。订单号：' + (order || '未填') + '。此刻签收状态仍未知。'
              : result
                ? '工具回执 · ' + result.result
                : '程序拒绝 · ' + reason
        }
        note="程序能调用的功能叫工具。写出要调用的函数名和参数叫提出函数调用。模型可以填单，是否执行由程序决定。"
      />
      {stage > 0 && (
        <details>
          <summary>把中文调用单翻给程序看</summary>
          <p>查订单对应函数 lookupOrder，单号对应参数 orderId。</p>
          <code>{'lookupOrder(' + JSON.stringify(order ? { orderId: order } : {}) + ')'}</code>
          <p>这里只展示调用格式。真实应用还要检查顾客身份和数据范围。</p>
        </details>
      )}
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
  const blocked = !direct && !connected
  const result = tried && !blocked ? lookup(true, !direct) : null
  function selectMode(v: boolean) {
    bypass(v)
    run(false)
  }
  return (
    <>
      <h2>给每个工具单独接线吗？</h2>
      <p>
        客服已获准查
        AX1234。先试着查，再接通订单服务。切换「本地直连」可比较单独写一段调用代码的做法。
      </p>
      <Pair options={['经 MCP', '本地直连']} value={direct} onChange={selectMode} />
      <div className="g-buttons">
        {!direct && (
          <button
            type="button"
            aria-pressed={connected}
            onClick={() => {
              link(!connected)
              run(false)
            }}
          >
            {connected ? '断开 MCP' : '连接 MCP'}
          </button>
        )}
        <button
          type="button"
          className="act-main"
          onClick={() => {
            run(true)
            if (blocked) remember(true)
            if (!direct && connected && failed) pass()
          }}
        >
          查订单
        </button>
      </div>
      <Signal
        path={
          direct
            ? ['客服', '本地函数', '订单']
            : ['客服', '客户端', connected ? '已连接' : '断开', '订单']
        }
        active={tried ? (blocked ? 2 : direct ? 2 : 3) : 0}
        title={
          (result
            ? '已签收'
            : tried
              ? '连接失败'
              : direct
                ? '本地直连'
                : connected
                  ? '已连接'
                  : '未连接') +
          ' · 本次查单 ' +
          (result?.reads ?? 0) +
          ' 次'
        }
        text={
          result
            ? (direct ? '直接调用查单函数。' : '经 MCP 发现并调用查单工具。') + result.result
            : tried
              ? '连接失败，没拿到服务的工具清单。无法判断订单是否存在。'
              : direct
                ? '应用里已经写了查单函数。'
                : connected
                  ? '已连接，工具清单里有查订单，还没有发查询。'
                  : '尚未连接订单服务。'
        }
        note="模型上下文协议（MCP）约定怎样发现和调用工具。协议统一了交流方式，查单仍靠业务服务。"
      />
      {failed && <p className="act-ticket">断开对照 · 未拿到工具清单，业务查单 0 次。</p>}
      <Wiring direct={direct} onChange={selectMode} />
    </>
  )
}

function Manual({ pass }: Props) {
  const [refundQuestion, change] = useState(false)
  const [attached, mount] = useState(false)
  const [draft, write] = useState(false)
  const [category, select] = useState('换货')
  const [basis, cite] = useState(true)
  const [confirm, requireApproval] = useState(true)
  const [memo, note] = useState('请拍清楚照片。')
  const topic = refundQuestion ? '退款' : '换货'
  const applied = attached && topic === category
  const fact = refundQuestion ? refund : photos
  const response =
    (basis ? '依据 · ' + fact.id + ' ' : '') +
    fact.fact +
    (confirm ? ' 状态 · 待确认，请小林决定是否提交。' : '') +
    (memo.trim() ? ' 手册提醒 · ' + memo.trim() : '')
  return (
    <>
      <h2>给助手写一页操作手册</h2>
      <p>
        {refundQuestion ? 'S10 退款退到哪里？' : 'S10 换货需要拍什么？'} 已查到 {fact.id}
        。保持条款不变，改一条手册指令。
      </p>
      <Pair
        options={['换货问题', '退款问题']}
        value={refundQuestion}
        onChange={(v) => {
          change(v)
          write(false)
        }}
      />
      <fieldset className="act-settings" onChange={() => write(false)}>
        <legend>编辑手册</legend>
        <label>
          适用分类{' '}
          <select value={category} onChange={(e) => select(e.target.value)}>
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
        <label className="act-input">
          附加提醒{' '}
          <input type="text" maxLength={48} value={memo} onChange={(e) => note(e.target.value)} />
        </label>
      </fieldset>
      <div className="g-buttons">
        <button
          type="button"
          aria-pressed={attached}
          onClick={() => {
            mount(!attached)
            write(false)
          }}
        >
          {attached ? '卸下手册' : '挂载手册'}
        </button>
        <button
          type="button"
          className="act-main"
          onClick={() => {
            write(true)
            if (applied && !refundQuestion && basis && confirm) pass()
          }}
        >
          生成草稿
        </button>
      </div>
      <Signal
        path={['已查条款', applied ? '读手册' : '普通回答', '草稿']}
        active={draft ? 2 : attached ? 1 : 0}
        title={
          (applied
            ? '命中' + category + '手册'
            : attached
              ? topic + '不匹配，跳过手册'
              : '未挂载') + ' · 写入 0 次'
        }
        text={
          draft
            ? applied
              ? response
              : fact.fact
            : '先核对问题分类与手册的适用范围，再生成。更改选项后需重新生成。'
        }
        note="可以按任务加载的一套操作说明和材料常叫技能（Skill）。附加提醒会原样抄进草稿，过时的提醒也可能混进来。手册无法授权，更不能替顾客确认。"
      />
    </>
  )
}

function Decisions({ pass }: Props) {
  const [agent, mode] = useState(false)
  const [scenario, select] = useState<Situation>('暂无申请')
  const [choices, choose] = useState<Action[]>([])
  const state = simulate(scenario, choices)
  const ended = state.done || state.exhausted
  function execute(action: Action) {
    const next = [...choices, action]
    choose(next)
    if (agent && simulate(scenario, next).reused) pass()
  }
  const observation =
    state.observations.at(-1) ?? '小林说「请帮 AX1234 办换货」。暂时没有查单回信。'
  return (
    <>
      <h2>读完这条回信，下一步做什么？</h2>
      <p>
        {agent
          ? '你扮演选择动作的助手（Agent）。看完每条新回信再选一步，包括选错在内最多三步。'
          : '走固定工作流（Workflow）。先查订单，已有申请就沿用，没有就查制度等确认。超时转人工。'}
      </p>
      <Pair
        options={['Workflow', 'Agent']}
        value={agent}
        onChange={(v) => {
          mode(v)
          choose([])
        }}
      />
      <div className="g-buttons">
        {situations.map((s) => (
          <button
            type="button"
            key={s}
            aria-pressed={scenario === s}
            onClick={() => {
              select(s)
              choose([])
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
            : state.reused
              ? '沿用 R7'
              : state.done
                ? '已停止'
                : state.used
                  ? '已用'
                  : '待选') +
          ' ' +
          state.used +
          ' / ' +
          limit +
          ' 步 · 写入 0 次'
        }
        text={observation + (state.exhausted ? ' 到达上限，未完成，停止循环。' : '')}
        note={
          ended
            ? '复盘每一步。固定分支也能应对已知的例外。'
            : agent
              ? '重复查单也会耗掉一步。试试直接提交，观察程序能否拦住。'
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
            onClick={() => execute(state.next)}
          >
            下一步
          </button>
        )}
        <button type="button" onClick={() => choose([])}>
          从头推演
        </button>
      </div>
      {!!choices.length && (
        <ol className="act-log">
          {choices.map((action, i) => (
            <li key={i}>
              <b>
                {i + 1} · {action}
              </b>{' '}
              → {state.observations[i]}
            </li>
          ))}
        </ol>
      )}
      <p className="act-note">
        同样的结果可能来自两条路。工作流按写好的分支推进，这里由你代演模型根据观察选动作。两条路都不能绕过确认检查。
      </p>
    </>
  )
}
function Resume({ pass }: Props) {
  const [saveNumber, keep] = useState(true)
  const [online, connect] = useState(true)
  const [guard, protect] = useState(true)
  const [limitRetries, bound] = useState(true)
  const [stage, change] = useState<
    'ready' | 'lost' | 'found' | 'duplicate' | 'blocked' | 'unknown'
  >('ready')
  const [attempts, attempt] = useState(0)
  const [last, remember] = useState('')
  const ready = stage === 'ready'
  const done = stage === 'found' || stage === 'duplicate'
  const result =
    stage === 'found'
      ? recover([initialReceipt], 'E1')
      : stage === 'duplicate'
        ? recover([initialReceipt], 'E2', 'retry')
        : null
  const count = result?.receipts.length ?? (ready ? 0 : 1)
  const stopped = limitRetries && attempts >= 2 && !done
  const text = ready
    ? '还没有发出申请。更改开关后请重新模拟中断。'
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
  function reset() {
    if (!ready) remember(text + ' 合计 ' + count + ' 张。')
    change('ready')
    attempt(0)
  }
  return (
    <>
      <h2>换班时，怎么找回丢失的回执？</h2>
      <p>小林已确认换货。门店刚建好申请，助手就中断。试着关闭一项保障，再重复同一场故障。</p>
      <fieldset className="act-settings" onChange={reset}>
        <legend>运行保障和故障条件</legend>
        <label>
          <input type="checkbox" checked={saveNumber} onChange={(e) => keep(e.target.checked)} />
          发出前保存编号
        </label>
        <label>
          <input type="checkbox" checked={guard} onChange={(e) => protect(e.target.checked)} />
          拦住换号提交
        </label>
        <label>
          <input type="checkbox" checked={limitRetries} onChange={(e) => bound(e.target.checked)} />
          最多核对两次
        </label>
        <label>
          <input type="checkbox" checked={online} onChange={(e) => connect(e.target.checked)} />
          回查服务可用
        </label>
      </fieldset>
      <div className="g-buttons">
        <button type="button" disabled={!ready} onClick={() => change('lost')}>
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
              if (recover([initialReceipt], 'E1').reused) pass()
            } else change('unknown')
          }}
        >
          按原号核对
        </button>
        <button
          type="button"
          disabled={ready || done || stopped}
          onClick={() => change(guard ? 'blocked' : 'duplicate')}
        >
          换号重试
        </button>
        <button type="button" onClick={reset}>
          重置
        </button>
      </div>
      <Signal
        path={[
          saveNumber ? '保存 E1' : '未保存',
          '已受理',
          '回信丢失',
          stage === 'duplicate' ? '新建' : '核对',
        ]}
        active={ready ? 0 : stage === 'lost' ? 2 : 3}
        title={
          (ready
            ? '未提交'
            : stopped
              ? '转人工'
              : stage === 'found'
                ? '查回 R8'
                : stage === 'duplicate'
                  ? '重复建单'
                  : stage === 'blocked'
                    ? '已拦截'
                    : '结果未知') +
          ' · ' +
          count +
          ' 张 · 已核对 ' +
          attempts +
          ' 次'
        }
        text={text + (stopped ? ' 已到上限，暂停并交人工处理。' : '')}
        note="围绕助手保存现场、限制动作和终止循环的一套程序常叫运行框架（Harness）。记下编号还得有门店配合回查。重新模拟会清空本轮记录。"
      />
      {last && <p className="act-ticket">上轮对照 · {last}</p>}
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
