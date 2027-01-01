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
  const [stage, step] = useState(0)
  const result = stage === 2 ? lookup(!denied) : null
  return (
    <>
      <h2>提议查单，谁来执行？</h2>
      <p>顾客问「AX1234 签收了吗？」让模型先填一张调用单。观察什么时候才有订单事实。</p>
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
            if (!denied) pass()
          }}
        >
          执行工具
        </button>
      </div>
      <Signal
        path={['问题', '提案', '程序核验', '回执']}
        active={stage === 2 && !denied ? 3 : stage}
        title={'业务查单 ' + (result?.reads ?? 0) + ' 次'}
        text={
          result
            ? (denied ? '程序拒绝：' : '工具回执：') + result.result
            : stage === 1
              ? 'lookupOrder({ "orderId": "AX1234" })。函数名和参数齐了，签收状态仍未知。'
              : '尚未提议。直接猜「已签收」能当凭据吗？'
        }
        note="切换权限会开始新一轮。两次提案可以完全一样，程序仍须独立检查订单归属。这里用开关代替身份校验。"
      />
    </>
  )
}
function Protocol({ pass }: Props) {
  const [direct, bypass] = useState(false)
  const [connected, link] = useState(false)
  const [failed, remember] = useState(false)
  const [tried, run] = useState(false)
  const blocked = !direct && !connected
  const result = tried && !blocked ? lookup(true, !direct) : null
  return (
    <>
      <h2>同一项查单能力，两种接法</h2>
      <p>应用已获准查询 AX1234。先试断开的路径，再连上服务。订单数据库始终是同一个。</p>
      <Pair
        options={['经 MCP', '本地直连']}
        value={direct}
        onChange={(v) => {
          bypass(v)
          run(false)
        }}
      />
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
            ? ['应用', '本地函数', '订单']
            : ['应用', '客户端', connected ? '已连接' : '断开', '订单']
        }
        active={tried ? (blocked ? 2 : direct ? 2 : 3) : 0}
        title={'本次查单 ' + (result?.reads ?? 0) + ' 次' + (failed ? ' · 已观察到断开失败' : '')}
        text={
          result
            ? (direct ? '直接调用 lookupOrder。' : '经 MCP 发现并调用 lookupOrder。') +
              result.result
            : tried
              ? '连接失败，没拿到服务提供的工具清单。无法判断订单是否存在。'
              : direct
                ? '本地代码已经有查单函数，绕过连接这一步。'
                : connected
                  ? '已连接，可发现 lookupOrder。还没有发查询。'
                  : '客户端尚未连接，试着发起查询。'
        }
        note="这里模拟连接、发现与调用。MCP 约定应用如何与服务通信，实际查单由服务里的业务函数完成。"
      />
    </>
  )
}
function Manual({ pass }: Props) {
  const [refundQuestion, change] = useState(false)
  const [attached, mount] = useState(false)
  const [draft, write] = useState(false)
  const applied = attached && !refundQuestion
  const fact = refundQuestion ? refund : photos
  return (
    <>
      <h2>手册什么时候派上用场？</h2>
      <p>
        {refundQuestion ? 'S10 退款退到哪里？' : 'S10 换货需要拍什么？'} 已查到 {fact.id}
        。试着只改手册，保留同一条依据。
      </p>
      <Pair
        options={['换货问题', '退款问题']}
        value={refundQuestion}
        onChange={(v) => {
          change(v)
          write(false)
        }}
      />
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
            if (applied) pass()
          }}
        >
          生成草稿
        </button>
      </div>
      <Signal
        path={['已查条款', applied ? '读手册' : '普通回答', '草稿']}
        active={draft ? 2 : attached ? 1 : 0}
        title={
          (applied ? '命中换货手册' : attached ? '退款不匹配，跳过手册' : '未挂载') + ' · 写入 0 次'
        }
        text={
          draft
            ? applied
              ? '依据 · ' + fact.id + ' ' + fact.fact + ' 状态 · 待确认，请小林决定是否提交。'
              : fact.fact
            : '手册内容预览 · 仅用于换货。先列条款编号和要求，再写办理状态，未经确认不得提交。'
        }
        note="手册提供做法，照片清单来自条款。这里按问题类型模拟加载，真实助手能否选对并照做，还要另测。"
      />
    </>
  )
}

function Decisions({ pass }: Props) {
  const [agent, mode] = useState(false)
  const [existing, setExisting] = useState(false)
  const [turn, step] = useState(0)
  const run = assemble(
    { ...minimal, agent, harness: true, workflow: true, rag: true, tool: true },
    { ...initial, task: existing ? 'repeat' : 'submit' },
  )
  const receipt = run.steps.find((s) => s.label === '查单回执')?.info ?? ''
  const reuse = receipt.includes('已有申请 R7')
  const stages = [
    ['读取目标', '顾客说「帮我提交 AX1234 换货」。订单状态未知。'],
    [agent ? '提议查单' : '执行查单节点', '查单回执 · ' + receipt + '。'],
    ...(reuse
      ? [[agent ? '看到回执，选择停止' : '命中已有申请分支', '沿用 R7，停止办理，不再提交。']]
      : [
          [agent ? '根据回执，选择查制度' : '执行查制度节点', photos.id + ' ' + photos.fact],
          ['等待顾客确认', '还没有这次换货的确认。流程暂停，不能提交。'],
        ]),
  ]
  const end = turn === stages.length - 1
  return (
    <>
      <h2>谁决定接下来走哪一步？</h2>
      <p>
        {agent
          ? '模拟 Agent 每次看完新材料再选一步。最多走三步。'
          : '固定流程已写好分支。查到申请就返回，否则查制度，等确认。'}
      </p>
      <Pair
        options={['Workflow', 'Agent']}
        value={agent}
        onChange={(v) => {
          mode(v)
          step(0)
        }}
      />
      <Pair
        options={['暂无申请', '已有申请']}
        value={existing}
        onChange={(v) => {
          setExisting(v)
          step(0)
        }}
      />
      <div className="g-buttons">
        <button
          type="button"
          className="act-main"
          disabled={end}
          onClick={() => {
            step(turn + 1)
            if (agent && reuse && !run.writes && turn + 1 === stages.length - 1) pass()
          }}
        >
          下一步
        </button>
        <button type="button" onClick={() => step(0)}>
          从头推演
        </button>
      </div>
      <Signal
        path={[
          '目标',
          '查单',
          ...(turn < 2 ? ['待决策'] : reuse ? ['停止'] : ['查制度', '等确认']),
        ]}
        active={turn}
        title={stages[turn][0] + ' · 写入 ' + run.writes + ' 次'}
        text={stages[turn][1]}
        note="两种做法都能避免重复申请。这里用预设规则代演模型选路。真实模型可能选错，程序仍要限制步数并校验提交条件。"
      />
    </>
  )
}
function Resume({ pass }: Props) {
  const [stage, change] = useState<'ready' | 'lost' | 'found' | 'duplicate'>('ready')
  const ledger = stage === 'ready' ? [] : [initialReceipt]
  const result =
    stage === 'found'
      ? recover(ledger, initialReceipt.request)
      : stage === 'duplicate'
        ? recover(ledger, 'E2', 'retry')
        : null
  const count = result?.receipts.length ?? ledger.length
  return (
    <>
      <h2>回执丢了，能再提交一次吗？</h2>
      <p>换货已确认。Harness 在发出请求前保存请求号 E1。模拟门店刚建好申请，助手就中断。</p>
      <div className="g-buttons">
        <button type="button" disabled={stage !== 'ready'} onClick={() => change('lost')}>
          模拟中断
        </button>
        <button
          type="button"
          className="act-main"
          disabled={stage !== 'lost'}
          onClick={() => {
            change('found')
            if (recover(ledger, initialReceipt.request).reused && ledger.length === 1) pass()
          }}
        >
          按原号核对
        </button>
        <button type="button" disabled={stage !== 'lost'} onClick={() => change('duplicate')}>
          换号重试
        </button>
        <button type="button" onClick={() => change('ready')}>
          重置
        </button>
      </div>
      <Signal
        path={['保存 E1', '已受理', '回信丢失', stage === 'duplicate' ? '新建' : '核对']}
        active={stage === 'ready' ? 0 : stage === 'lost' ? 2 : 3}
        title={'门店视角 · 合计 ' + count + ' 张申请'}
        text={
          result
            ? result.reused
              ? '按 E1 查回 ' + result.receipt + '，恢复原进度，无需再写入。'
              : 'E2 被视为新请求，新增 ' + result.receipt + '。原来的 R8 也还在。'
            : stage === 'lost'
              ? '门店已有 E1 → R8。助手只知道 E1 超时，结果未知。现在怎样恢复？'
              : '先记下 E1。这里的保存只在本次教学模拟中有效。'
        }
        note="此例门店支持按请求号查回执。若无法查清，要保留待核对状态并交人工处理。超时不能证明建单失败。"
      />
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
