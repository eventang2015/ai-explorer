import { useState, type ReactNode } from 'react'
import { originalTickets, primerLabs, routeTickets, type Ticket } from '../data/primer-labs'
import { Choice, Facts, Meters, MiniBench, Trail } from './MiniBench'

function Speaker({ view }: { view: string }) {
  return (
    <svg viewBox="0 0 130 112" role="img" aria-label="音箱正面带圆形网罩，右下角有一道裂纹" fill="none">
      <defs>
        <pattern id={view} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".8" fill="currentColor" />
        </pattern>
      </defs>
      <rect x="25" y="7" width="80" height="98" rx="12" stroke="currentColor" strokeWidth="2" />
      <circle cx="65" cy="56" r="29" stroke="currentColor" strokeWidth="2" fill={'url(#' + view + ')'} />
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
    update([...tickets, { id: next, label, message: label === '换货' ? '想换新机' : '不换，要退款' }])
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
                const group = e.currentTarget.closest('fieldset')
                update(tickets.filter((t) => t.id !== id))
                requestAnimationFrame(() =>
                  group?.querySelector<HTMLButtonElement>('button:enabled')?.focus(),
                )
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
  const lab = primerLabs[id]
  const [choices, select] = useState(() => lab.fields.map(() => 0))
  const [tickets, edit] = useState(originalTickets)
  const [stage, move] = useState(0)
  const [halted, halt] = useState(false)
  const [runs, infer] = useState(0)
  const [status, chooseStatus] = useState(-1)
  const [date, chooseDate] = useState(-1)
  const [acted, mark] = useState(false)
  const [a, b, c] = choices
  function reset() {
    select(lab.fields.map(() => 0))
    edit(originalTickets)
    move(0)
    halt(false)
    infer(0)
    chooseStatus(-1)
    chooseDate(-1)
    mark(false)
  }
  function pick(i: number, n: number) {
    select(choices.map((v, j) => (i === j ? n : v)))
    if (id === '0.09') {
      move(0)
      halt(false)
    }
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
  let scene: ReactNode = null
  let facts: ReactNode = <Facts rows={rows} />
  let pass = false
  switch (id) {
    case '0.07': {
      pass =
        a === 1 &&
        b === 1 &&
        tickets.length === originalTickets.length &&
        tickets.every(
          (t, i) =>
            t.id === originalTickets[i].id && t.label === (i === 1 ? '退款' : originalTickets[i].label),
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
      pass = tune && a === 2 && b === 0 && c === 0 && runs > 0
      break
    }
    case '0.09': {
      const pieces = ['换货申请', a ? '已经' : '需要', bars![b][0], '停止']
      const done = stage === 2
      after = (
        <div className="g-buttons">
          <button
            type="button"
            className="mini-primary"
            disabled={done || halted}
            onClick={() => {
              move(stage + 1)
              mark(true)
            }}
          >
            生成下一片
          </button>
          <button
            type="button"
            disabled={done || halted}
            onClick={() => {
              halt(true)
              mark(true)
            }}
          >
            提前停止
          </button>
          <button
            type="button"
            onClick={() => {
              move(0)
              halt(false)
              mark(true)
            }}
          >
            重播
          </button>
        </div>
      )
      scene = (
        <Trail
          items={halted ? [...pieces.slice(0, 2 + stage), '手动停下'] : pieces.slice(0, 2 + stage)}
        />
      )
      const hasWord = stage >= 1
      const current = rows[0][1] + (hasWord ? bars![b][0] : '')
      facts = <Facts rows={[[hasWord ? '前文已更新' : '当前前文', current], rows[1]]} />
      verdict = halted
        ? '手动停止 · ' + current
        : !stage
          ? '下一片还没接上'
          : current + (done ? '' : '…')
      reason = done
        ? '最后一片是停止标记，它不显示在回复里。' + reason
        : halted
          ? '你叫停了生成，也可以让它自己遇到停止标记。'
          : stage === 1
            ? '这一片也成了前文，再走一步。'
            : '选好多数或少数票，再生成下一片。'
      pass = done && a === 1
      break
    }
    case '0.10': {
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
              mark(true)
            }}
          />
          <Choice
            label="校对 R7 · 送达日期"
            labels={times}
            value={date}
            pick={(k) => {
              chooseDate(k)
              mark(true)
            }}
          />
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
      pass = ok && a === 2
      break
    }
    case '0.01': {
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
      pass = ok && a === 1
      break
    }
    case '0.02': {
      const picked = Number(rows[1][1])
      scene = (
        <>
          <div className="mini-tickets" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <span data-hot={i < bars![0][1]} data-pick={picked === i + 1} key={i}>
                {i + 1}
                <br />
                {i < bars![0][1] ? '签' : '发'}
              </span>
            ))}
          </div>
          <small>
            {a ? '低温' : '常温'} · 圈出第 {picked} 张。签＝签收，发＝发出。
          </small>
        </>
      )
      pass = a === 1 && b === 0
      break
    }
    case '0.11': {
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
              <span>{a === 2 ? '无法读图' : a === 1 ? '右下角有裂纹' : '音箱裂纹.jpg'}</span>
            )}
          </div>
        </div>
      )
      pass = a === 2 && b === 1
      break
    }
    case '0.12': {
      scene = (
        <>
          <Trail items={['本机', b ? 'AX1234 → 门店' : '未查单', rows[1][1]]} />
          <Trail items={['问题' + (b === 1 ? '＋状态' : ''), a ? '云端生成' : '本机生成']} />
        </>
      )
      pass = a === 0 && b === 2
      break
    }
  }
  return (
    <MiniBench
      {...{ id, title: lab.title, task: lab.task, pass, reset }}
      controls={
        <>
          {before}
          {lab.fields.map(([label, labels], i) => (
            <Choice
              key={label}
              group={i}
              {...{ label, labels }}
              value={choices[i]}
              pick={(n) => pick(i, n)}
            />
          ))}
          {after}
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
