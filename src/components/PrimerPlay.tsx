import { Generation } from './InsideGeneration'
import { AssembleReply, AutoTrain, CheckClaims, Deeper, FourRoutes } from './InsidePractice'
import { Sampling } from './InsideScores'
import { useState, type ReactNode } from 'react'
import { originalTickets, primerLabs, routeTickets, type Ticket } from '../data/primer-labs'
import { Choice, Facts, Meters, MiniBench, Trail } from './MiniBench'

import { SpeechSample } from './FieldSamples'
function Speaker({ view }: { view: string }) {
  return (
    <svg
      viewBox="0 0 130 112"
      role="img"
      aria-label="音箱正面带圆形网罩，右下角有一道裂纹"
      fill="none"
    >
      <defs>
        <pattern id={view} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".8" fill="currentColor" />
        </pattern>
      </defs>
      <rect x="25" y="7" width="80" height="98" rx="12" stroke="currentColor" strokeWidth="2" />
      <circle
        cx="65"
        cy="56"
        r="29"
        stroke="currentColor"
        strokeWidth="2"
        fill={'url(#' + view + ')'}
      />
      <rect x="53" y="17" width="24" height="3" rx="1.5" fill="currentColor" />
      <path
        d="M102 101L93 92L96 88L86 82M93 92L89 93L85 91"
        stroke="var(--blue)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function EditTickets({ tickets, update }: { tickets: Ticket[]; update: (next: Ticket[]) => void }) {
  function add(label: Ticket['label']) {
    const next = 1 + Math.max(3, ...tickets.map((t) => t.id))
    update([
      ...tickets,
      { id: next, label, message: label === '换货' ? '想换新机' : '不换，要退款' },
    ])
  }
  return (
    <fieldset className="mini-samples">
      <legend>历史便签 · {tickets.length} / 6</legend>
      {tickets.map(({ id, message, label }, index) => (
        <div key={id}>
          <span>
            {message} → <b>{label}</b>
          </span>
          <div className="g-buttons">
            <button
              type="button"
              aria-label={'改标签，第' + (index + 1) + '张，' + message}
              onClick={() =>
                update(
                  tickets.map((t) =>
                    t.id === id ? { ...t, label: t.label === '退款' ? '换货' : '退款' } : t,
                  ),
                )
              }
            >
              改标签
            </button>
            <button
              type="button"
              aria-label={'删除第' + (index + 1) + '张，' + message}
              onClick={(e) => {
                const row = e.currentTarget.parentElement?.parentElement
                const neighbour =
                  row?.nextElementSibling?.querySelector<HTMLButtonElement>('button:enabled') ??
                  row?.previousElementSibling?.querySelector<HTMLButtonElement>('button:enabled')
                neighbour?.focus({ preventScroll: true })
                update(tickets.filter((t) => t.id !== id))
              }}
            >
              删除
            </button>
          </div>
        </div>
      ))}
      <div className="g-buttons">
        {(['换货', '退款'] as const).map((v) => (
          <button type="button" key={v} disabled={tickets.length >= 6} onClick={() => add(v)}>
            ＋加{v}样本
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export default function PrimerPlay({ id }: { id: string }) {
  if (id === '0.09') return <Generation id={id} />
  if (id === '0.02') return <Sampling id={id} />
  return <Station id={id} />
}

function Station({ id }: { id: string }) {
  const lab = primerLabs[id]
  const [choices, select] = useState(() => lab.fields.map(() => 0))
  const [tickets, edit] = useState(originalTickets)
  const [stage, move] = useState(0)
  const [compared, compare] = useState(false)
  const [routes, trace] = useState(0)
  const [description, describe] = useState('右下角有裂纹')
  const [runs, infer] = useState(0)
  const [status, chooseStatus] = useState(-1)
  const [date, chooseDate] = useState(-1)
  const [acted, mark] = useState(false)
  const [sawRule, noteRule] = useState(false)
  const [diagnosis, diagnose] = useState(-1)
  const [revised, revise] = useState(false)
  const [a, b] = choices
  function reset() {
    select(lab.fields.map(() => 0))
    edit(originalTickets)
    move(0)
    compare(false)
    trace(0)
    describe('右下角有裂纹')
    infer(0)
    chooseStatus(-1)
    chooseDate(-1)
    mark(false)
    noteRule(false)
    diagnose(-1)
    revise(false)
  }
  function pick(i: number, n: number) {
    if (id === '0.07' && (i === 0 ? n === 0 && b === 1 : a === 0 && n === 1)) noteRule(true)
    diagnose(-1)
    revise(false)
    if (id === '0.01') compare(false)
    if (id === '0.12') {
      const loc = i === 0 ? n : a,
        tool = i === 1 ? n : b
      trace((r) => r | (loc === 0 && tool === 2 ? 1 : loc === 1 && tool === 0 ? 2 : 0))
    }
    select(choices.map((v, j) => (i === j ? n : v)))
    infer(0)
    chooseStatus(-1)
    chooseDate(-1)
    mark(true)
  }
  const output = id === '0.07' ? routeTickets(choices, tickets) : lab.run(choices)
  const { rows, bars } = output
  let { verdict, reason } = output
  let before: ReactNode = null
  let after: ReactNode = null
  let extension: ReactNode = null
  let scene: ReactNode = null
  let facts: ReactNode = <Facts rows={rows} />
  let pass = false
  switch (id) {
    case '0.07': {
      pass =
        sawRule &&
        a === 1 &&
        b === 1 &&
        tickets.length === originalTickets.length &&
        tickets.every(
          (t, i) =>
            t.id === originalTickets[i].id &&
            t.label === (i === 1 ? '退款' : originalTickets[i].label),
        )
      if (a === 1)
        after = (
          <EditTickets
            tickets={tickets}
            update={(next) => {
              edit(next)
              mark(true)
            }}
          />
        )
      scene = (
        <Trail
          items={[
            '「' + lab.fields[1][1][b] + '」',
            a === 0 ? '命中「换」' : a === 1 ? tickets.length + ' 张同组便签' : '预设输出',
            verdict.split(' → ')[1],
          ]}
        />
      )
      if (a === 1 && b === 1 && !sawRule)
        reason = '先切回「手写条件」看它怎样处理否定，再比较历史计票。便签会保留。'
      break
    }
    case '0.08': {
      const tune = stage === 1
      before = (
        <Choice
          label="怎样学"
          labels={['训练', '微调']}
          value={stage}
          pick={(n) => {
            move(n)
            infer(0)
            mark(true)
          }}
        />
      )
      after = (
        <div className="g-buttons">
          <button
            className="mini-primary"
            type="button"
            onClick={() => {
              infer(runs + 1)
              mark(true)
            }}
          >
            推理
          </button>
        </div>
      )
      scene = (
        <Trail
          items={[
            tune ? '原表 3 张' : '从零开始',
            tune ? '再加 ' + a + ' 张' : '数 ' + (a + 3) + ' 张',
            '推理 ' + runs + ' 次',
          ]}
        />
      )
      if (!runs) {
        verdict = acted ? '当前表 · ' + verdict.replace('分流结果 · ', '') : '表已学好，等待推理'
        reason = '这是这组样本的多数票。点「推理」，让新留言借用这张表，再观察样本数量。'
      } else reason = '查表 ' + runs + ' 次，样本仍是 ' + (3 + a) + ' 张。' + reason
      return (
        <AutoTrain
          id={id}
          reset={reset}
          tally={
            <Deeper label="换成计票表，对照微调与推理">
              <div>
                {before}
                {lab.fields.map(([label, labels], i) => (
                  <Choice
                    key={label}
                    group={i}
                    label={label}
                    labels={labels}
                    value={choices[i]}
                    pick={(n) => pick(i, n)}
                  />
                ))}
                {after}
              </div>
              <div className="inside-note" role="status">
                {scene}
                {facts}
                {bars && <Meters bars={bars} />}
                <b data-live-detail>
                  {verdict} · 已推理 {runs} 次
                </b>
                <p>{reason}</p>
              </div>
            </Deeper>
          }
        />
      )
    }
    case '0.10': {
      extension = <CheckClaims key={a} receipt={a} />
      const labels = ['待审批', '已获批准', '暂不能确认']
      const times = ['周五送到', '预计周五送到', '没有可靠日期']
      after = (
        <>
          <Choice
            label="校对 R7 · 审批状态"
            labels={labels}
            value={status}
            pick={(k) => {
              chooseStatus(k)
              revise(false)
              mark(true)
            }}
          />
          <Choice
            label="校对 R7 · 送达日期"
            labels={times}
            value={date}
            pick={(k) => {
              chooseDate(k)
              revise(false)
              mark(true)
            }}
          />
          {a === 2 && (
            <>
              <Choice
                label="草稿写「周五一定送到」，错在哪儿？"
                labels={['查错订单', '夸大预计', '完全没提日期']}
                value={diagnosis}
                pick={(k) => {
                  diagnose(k)
                  revise(false)
                  mark(true)
                }}
              />
              <div className="g-buttons">
                <button
                  type="button"
                  disabled={status < 0 || date < 0 || diagnosis < 0}
                  onClick={() => revise(true)}
                >
                  确认改写
                </button>
              </div>
            </>
          )}
        </>
      )
      const complete = status >= 0 && date >= 0
      const ok = status === [0, 1, 1, 2][a] && date === [2, 2, 1, 2][a]
      scene = <Trail items={['R7', labels[status] ?? '审批？', times[date] ?? '日期？']} />
      facts = <Facts rows={complete ? rows : rows.slice(0, 2)} />
      verdict = complete
        ? (ok ? '这句有据 · ' : '还要改 · ') + verdict
        : a === 3
          ? '先核对编号'
          : '还差' + (status < 0 && date < 0 ? '两处' : '一处') + '待校对'
      if (!complete) reason = '选好两处改写，再与回执核对。'
      else if (!ok && a !== 3)
        reason = (status !== [0, 1, 1, 2][a] ? '再看审批状态。' : '再看日期和确定程度。') + reason
      pass = ok && a === 2 && diagnosis === 1 && revised
      if (a === 2 && ok) {
        verdict = pass ? '改写有据 · R7 已获批准，预计周五送到。' : '还要找出承诺错在哪里'
        reason = pass
          ? '原话多承诺了「一定」。更正时保留「预计」，并明确时间仍可能变化。'
          : revised
            ? '比较「预计」和「一定」，它们说的把握一样大吗？'
            : '找出原句的问题，然后确认改写。'
      }
      break
    }
    case '0.01': {
      extension = <AssembleReply key={a} receipt={a} onCompare={compare} />
      const options = ['暂时无法核实', '已受理，尚未批准', '已批准并发货']
      after = (
        <Choice
          label="应用能对顾客确认什么？"
          labels={options}
          value={status}
          pick={(k) => {
            chooseStatus(k)
            mark(true)
          }}
        />
      )
      scene = (
        <div className="mini-layers">
          {['模型写草稿', '应用核对 AX1234', '仓库给记录'].map((s, i) => (
            <div key={s}>
              <b>{s}</b>
              <span>{[rows[1][1], '订单号和状态能对上吗？', rows[2][1]][i]}</span>
            </div>
          ))}
        </div>
      )
      facts = null
      const ok = status === (a === 1 ? 1 : 0)
      verdict = status < 0 ? '等待你的核对' : (ok ? '判断正确 · ' : '再看一次 · ') + verdict
      if (status < 0) reason = '上面是文字，下面是仓库查询结果。选出应用能确认的那一句。'
      if (ok && a === 1 && !compared)
        reason = '打开下方「拆开应用」，关闭模型写草稿。查单和核对还开着，结论会变吗？'
      pass = ok && a === 1 && compared
      break
    }
    case '0.11': {
      extension = <SpeechSample />
      if (a === 1) {
        after = (
          <label className="mini-edit">
            自己写描述
            <textarea
              rows={3}
              maxLength={96}
              value={description}
              onChange={(e) => describe(e.target.value)}
            />
          </label>
        )
        const value = description.trim()
        const location = value.includes('右下')
        const shape = value.includes('圆形') && value.includes('网罩')
        facts = (
          <Facts
            rows={[
              ['文字提到右下', location ? '是' : '没有'],
              ['提到圆形和网罩', shape ? '是' : '没有'],
              ['可回看网罩', '不可以，只有描述'],
            ]}
          />
        )
        verdict = value ? '只能转述这段文字' : '还没有送出描述'
        reason =
          '这里只找「右下」「圆形」「网罩」几个字，不能判断你描述得对不对。写成「没有裂纹」也能发出去。换回原图，检查哪些细节丢了。'
      }
      scene = (
        <div className="mini-images">
          <div>
            <b>顾客看到</b>
            <Speaker view="customer-mesh" />
          </div>
          <div>
            <b>模型收到</b>
            {a === 2 && b ? (
              <Speaker view="model-mesh" />
            ) : (
              <span>
                {a === 2 ? '无法读图' : a === 1 ? description.trim() || '空白描述' : '音箱裂纹.jpg'}
              </span>
            )}
          </div>
        </div>
      )
      pass = a === 2 && b === 1
      break
    }
    case '0.12': {
      extension = <FourRoutes cloud={a} tool={b} />
      scene = (
        <>
          <Trail items={['本机', b ? 'AX1234 → 门店' : '未查单', rows[1][1]]} />
          <Trail items={['问题' + (b === 1 ? '＋状态' : ''), a ? '云端生成' : '本机生成']} />
        </>
      )
      after = (
        <p>
          对照记录　{routes & 1 ? '✓ 本机查单超时，门店仍收到单号' : '先试本机推理和查询超时'} ·{' '}
          {routes & 2 ? '✓ 云端不查单，模型只收到问题' : '再试云端推理和不查单'}
        </p>
      )
      pass = routes === 3
      break
    }
  }
  return (
    <MiniBench
      {...{ id, title: lab.title, task: lab.task, pass, reset }}
      extension={extension}
      controls={
        <>
          {before}
          {lab.fields.map(([label, labels], i) =>
            id === '0.07' && i === 0 ? (
              <Choice
                key={label}
                group={0}
                label={label}
                labels={labels.slice(0, 2)}
                value={a}
                pick={(n) => pick(0, n)}
              />
            ) : (
              <Choice
                key={label}
                group={i}
                {...{ label, labels }}
                value={choices[i]}
                pick={(n) => pick(i, n)}
              />
            ),
          )}
          {after}
          {id === '0.07' && (
            <details className="in-depth">
              <summary>再看两种复杂方法</summary>
              <p>先把条件和计票对照完，再看两个模拟结果。它们不会随便签变化。</p>
              <Choice
                label="预设案例"
                labels={lab.fields[0][1].slice(2)}
                value={a - 2}
                pick={(n) => pick(0, n + 2)}
              />
            </details>
          )}
        </>
      }
    >
      {scene}
      {facts}
      {bars && <Meters bars={bars} />}
      <strong>{verdict}</strong>
      {acted && <p>{reason}</p>}
    </MiniBench>
  )
}
