import { useEffect, useState, type ReactNode } from 'react'
import { graphSearch, order, type Point } from './labs/search/geometry'
import records from '../data/diagnosis.json'
import card from '../../labs/06/exchange-check/SKILL.md?raw'
import { refund } from '../lib/store-terms'
import '../styles/workshop.css'
import { Relations, Checkpoints, Decision } from './labs/Routes'

function Options({
  labels,
  value,
  change,
}: {
  labels: string[]
  value: number
  change: (index: number) => void
}) {
  return (
    <div className="g-buttons">
      {labels.map((s, i) => (
        <button key={s} aria-pressed={i === value} onClick={() => change(i)}>
          {s}
        </button>
      ))}
    </div>
  )
}
function Result({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="lab-readout" aria-live="polite">
      <b>{title}</b>
      {children}
    </div>
  )
}
function Graph() {
  const [index, select] = useState(0)
  const [error, inject] = useState(true)
  const [hops, walk] = useState(0)
  const rows = [
    ['AX1', '红批', '外壳破损'],
    ['AX2', '红批', '开机有杂音'],
    ['AX3', '蓝批', '外壳破损'],
  ]
  const edges = rows.map((r, i) => (error && i === 2 ? '红批' : r[1]))
  const batch = edges[index]
  const related = rows.filter((_, i) => i !== index && edges[i] === batch)
  return (
    <>
      <h2>选择起点和关系表</h2>
      <Options labels={rows.map((r) => r[0])} value={index} change={select} />
      <label>
        <input type="checkbox" checked={error} onChange={() => inject(!error)} /> 把 AX3 误连到红批
      </label>
      <Options
        labels={['只看起点', '第一跳 · 找批次', '第二跳 · 找同批单']}
        value={hops}
        change={walk}
      />
      <Relations rows={rows} edges={edges} start={index} hops={hops} correct={() => inject(!error)} />
      <div className="lab-grid">
        {rows.map(([id, b, note], i) => (
          <div key={id} data-lit={i === index || (hops === 2 && batch === edges[i])}>
            <b>
              {id} → {edges[i]}
            </b>
            <p>
              工单原文
              <br />
              {b} · {note}
            </p>
          </div>
        ))}
      </div>
      <Result
        title={
          rows[index][0] +
          (hops ? ' → ' + batch : '') +
          (hops === 2 ? ' → ' + (related.map((r) => r[0]).join('、') || '没有其他记录') : '')
        }
      >
        <p>
          {hops !== 2
            ? '先预测，同样写了“破损”的两张单会在一起吗？'
            : error
              ? '核对 AX3 的原文。关系表说红批，原文却写蓝批。取消误连再查一次。'
              : related.length
                ? '候选通过批次核对。AX2 写的是杂音，还需分别追查原因。'
                : '这里只有一张蓝批工单。没有同批候选，不能断言该批没有其他问题。'}
        </p>
      </Result>
    </>
  )
}
function Skills() {
  const [text, input] = useState('到货破损，想换货')
  const [allowed, allow] = useState(false)
  const [confirmed, confirm] = useState(false)
  const tasks = ['到货破损，想换货', '查退款进度', '不换货，想退款']
  const hit = text.includes('换货')
  const [header, body] = card.trim().replaceAll('\r', '').split('\n---\n')
  return (
    <>
      <h2>① 发现卡片</h2>
      <pre>{header.slice(4)}</pre>
      <Options
        labels={tasks}
        value={tasks.indexOf(text)}
        change={(i) => {
          input(tasks[i])
          confirm(false)
        }}
      />
      <h2>② 按“换货”匹配</h2>
      <pre>{hit ? body.trim() : '未载入正文 · 没有匹配字样'}</pre>
      <label>
        <input type="checkbox" checked={allowed} onChange={() => allow(!allowed)} /> 当前店员有办理权限
      </label>
      <label>
        <input
          type="checkbox"
          checked={confirmed}
          disabled={text !== tasks[0]}
          onChange={() => confirm(!confirmed)}
        />{' '}
        顾客已明确确认本次换货
      </label>
      <Result title="③ 如果现在申请">
        <p>
          {!hit
            ? '未选择换货流程。'
            : text !== tasks[0]
              ? '误匹配。原话否定了换货，停止办理。'
              : !allowed
                ? '权限不足，操作卡不能代替授权。'
                : !confirmed
                  ? '停在确认步骤，尚未写入。'
                  : '通过本页两项检查，交给后端复核订单和申请号。这里不发请求。'}
        </p>
      </Result>
    </>
  )
}
function Harness() {
  const [saving, enable] = useState(true)
  const [actions, record] = useState<number[]>([])
  const spent = actions.length
  const [at, advance] = useState(0)
  const [saved, checkpoint] = useState(0)
  const [model, swap] = useState(false)
  const [log, append] = useState('两次行动机会。查单、查制度各用一次。')
  const steps = ['查订单', '查制度', '等待本人确认']
  return (
    <>
      <h2>运行程序的工作台</h2>
      <label>
        <input type="checkbox" checked={saving} disabled={spent > 0} onChange={() => enable(!saving)} />{' '}
        每一步保存检查点（开始前选择）
      </label>
      <div className="lab-grid">
        <div>
          当前模型<b>{model ? '乙' : '甲'}</b>
        </div>
        <div>
          剩余步数<b>{2 - spent}</b>
        </div>
        <div>
          已保存<b>{saved ? steps[saved - 1] + '完成' : '无'}</b>
        </div>
      </div>
      <div className="g-buttons">
        <button
          disabled={at === 2 || spent === 2}
          onClick={() => {
            append(steps[at] + (at ? ' → S10-P@2，需要两张照片。' : ' → AX1234，商品 S10。'))
            advance(at + 1)
            if (saving) checkpoint(at + 1)
            record([...actions, at])
          }}
        >
          执行下一步
        </button>
        <button
          onClick={() => {
            advance(saved)
            append(saved ? '从上次保存的位置恢复。' : '找不到检查点，只能从查单开始。')
          }}
        >
          中断并恢复
        </button>
        <button
          onClick={() => {
            swap(!model)
            append('只切换模型，运行位置和剩余次数都不变。')
          }}
        >
          切换模型
        </button>
      </div>
      <Checkpoints at={at} saved={saved} spent={spent} actions={actions} />
      <Result title={'下一步 · ' + steps[at]}>
        <p>{log}</p>
        {spent === 2 && at !== 2 && (
          <p>
            预算已耗尽。
            {actions[1] === 0
              ? '重复查单用完了最后一次机会，未能查制度。'
              : '两步都执行过，但中断后没有保存好的结果可供恢复。'}
          </p>
        )}
      </Result>
      <p>
        按顺序执行一次、中断、切换模型、再执行一次。重置后关闭检查点，重复同样的动作。预算由独立计数器保存。
      </p>
    </>
  )
}
function Neighbors() {
  const [ef, width] = useState(1)
  const [y, move] = useState(2)
  const q: Point = [8, y]
  const exact = order(q)
  const frames = graphSearch(q, ef).filter((f) => !f.layer)
  const { kept, seen } = frames.at(-1)!
  return (
    <>
      <h2>固定 K = 1，只改搜索过程</h2>
      <Options
        labels={['查询 [8, 2]', '查询 [8, 5]']}
        value={y === 2 ? 0 : 1}
        change={(i) => move(i ? 5 : 2)}
      />
      <Options labels={['ef = 1', 'ef = 2']} value={ef - 1} change={(i) => width(i + 1)} />
      <div className="distance">
        {exact.map(({ id, d }) => (
          <div key={id}>
            <b>{id}</b>
            <span style={{ width: d * 10 + '%' }} />
            {d.toFixed(2)}　{seen.includes(id) ? '已测' : '跳过'}
          </div>
        ))}
      </div>
      <Result
        title={
          '精确第一名 ' +
          exact[0].id +
          '　图搜索 ' +
          kept[0] +
          '　' +
          (kept[0] === exact[0].id ? '命中' : '漏检')
        }
      >
        <p>
          底层展开顺序　
          {frames
            .map((f) => f.inspected)
            .filter(Boolean)
            .join(' → ')}
          。测过 {seen.length} / 6 个点。
        </p>
        <p>
          {y === 5
            ? 'D 本来就是第一，C 排在 D 和 B 之后。容量增至 2 仍未通过 C，第一名也没变。'
            : !seen.includes('F')
              ? 'C 比 D 远，没能继续展开。经由 C 才能走到 E 和 F。'
              : '保留 C 后可以沿 C → E → F 继续走。多测几个点，第一名一定会变吗？'}
        </p>
      </Result>
    </>
  )
}
function Mcp() {
  const [listed, list] = useState(false)
  const [allowed, allow] = useState(true)
  const [history, record] = useState<string[]>([])
  return (
    <>
      <h2>宿主 → 客户端 → 门店服务</h2>
      <div className="g-buttons">
        <button
          onClick={() => {
            list(true)
            record([...history, 'tools/list → 查单 read_order（需要订单号）'])
          }}
        >
          列出工具
        </button>
        <button
          disabled={!listed}
          onClick={() =>
            record([
              ...history,
              'tools/call → read_order(AX1234) → ' + (allowed ? 'S10 已签收' : '服务拒绝，未返回订单'),
            ])
          }
        >
          请求查单
        </button>
      </div>
      <label>
        <input type="checkbox" checked={allowed} onChange={() => allow(!allowed)} /> 服务允许读取订单
      </label>
      <Result title="最近四条消息">
        <pre>{history.slice(-4).join('\n') || '还没有请求。先列出工具。'}</pre>
      </Result>
      <p>这个服务公开工具名称。连续两次请求之间只改读取权限，观察工具名与返回值各自有没有变化。</p>
    </>
  )
}
function Agent() {
  const [order, select] = useState(0)
  const [choice, propose] = useState(-1)
  const actions = ['沿用 R7 查进度', '请顾客确认后申请', '保留原请求号核对']
  return (
    <>
      <h2>① 观察查单回执</h2>
      <Options
        labels={['已有申请 R7', '确认尚未申请', '查询超时，结果未知']}
        value={order}
        change={(i) => {
          select(i)
          propose(-1)
        }}
      />
      <h2>② 你会怎么做？</h2>
      <Options labels={actions} value={choice} change={propose} />
      <Decision order={order} choice={choice} actions={actions} />
      {choice >= 0 && (
        <Result title={choice === order ? '判断一致' : '再核对一次回执'}>
          <p>固定脚本总是请顾客确认后申请。根据观察选路的助手建议「{actions[order]}」。</p>
          <p>
            {
              [
                'R7 说明已受理。再申请可能造成重复。',
                '没有待办，但仍缺当前意愿。两条路径这次一致。',
                '没有收到答复，不能推断没受理。换请求号会让去重失效。',
              ][order]
            }
          </p>
        </Result>
      )}
    </>
  )
}
function Prompt() {
  const [rule, pick] = useState(0)
  const [source, add] = useState(0)
  const evidence = [
    '无资料',
    refund.id + ' ' + refund.fact,
    'AX1234 退款进度 · 预计周五到账，时间可能变化。',
  ]
  return (
    <>
      <h2>① 指令</h2>
      <Options labels={['给个简短答复', '只依据材料，注明无法确认的部分']} value={rule} change={pick} />
      <h2>② 随请求提供的资料</h2>
      <Options labels={['空', '退款制度', '该单进度']} value={source} change={add} />
      <pre>
        顾客　AX1234 周五能收到退款吗？{'\n'}材料　{evidence[source]}
      </pre>
      <Result title="③ 一种可能的回答">
        <p>
          {source === 2
            ? '预计周五到账，但不能保证。'
            : rule
              ? source === 1
                ? '只能确认退款渠道。需要另查该单进度。'
                : '资料不足，无法确认日期。'
              : '周五能收到。'}
        </p>
        <b>
          {source === 2
            ? '证据支持预计日期，仍不能保证。'
            : rule
              ? '保留了不确定性。'
              : '缺少日期证据。顾客问题里的“周五”被误当成事实。'}
        </b>
      </Result>
    </>
  )
}

function Diagnose() {
  const [strategy, choose] = useState(0)
  const [index, select] = useState(0)
  const [stage, answer] = useState(-1)
  const [draft, edit] = useState<string>()
  const row = records[index]
  const original = strategy ? row.routed : row.output
  const value = draft ?? original
  const [desk, source] = value.split('|')
  const [expected, ref] = row.expected.split('|')
  const format = /^[^|\s]+\|[A-Z]+\d+$/.test(value)
  return (
    <>
      <h2>① 从哪一段查起？</h2>
      <Options
        labels={['固定大模型 · 53/100', '自动分流 · 60/100']}
        value={strategy}
        change={(i) => {
          choose(i)
          edit(undefined)
        }}
      />
      <label>
        检索题{' '}
        <select
          className="field"
          value={index}
          onChange={(e) => {
            select(+e.target.value)
            edit(undefined)
            answer(-1)
          }}
        >
          {records.map(({ id, question }, i) => (
            <option key={id} value={i}>
              {id}　{question}
            </option>
          ))}
        </select>
      </label>
      <p>{row.question}</p>
      <p>
        要求输出「受理点|来源编号」，使用英文竖线。实际收到 <code>{original}</code>。
      </p>
      <Options labels={['查候选材料', '查发出的消息', '查输出格式']} value={stage} change={answer} />
      {stage >= 0 && (
        <>
          <Result
            title={
              [
                '找到了材料。继续核对它有没有进请求。',
                '消息含原文。接下来对照来源编号。',
                '定位到第一道失败检查。再验证材料是否齐全。',
              ][stage]
            }
          >
            <p>
              候选和发送的消息都有「{row.material}」。预期 <code>{row.expected}</code>，收到{' '}
              <code>{original}</code>。评分器记录「{strategy ? row.routedVerdict : row.verdict}」。
            </p>
            <p>
              这组 20 题都查到参考材料、发出了对应来源，竖线左侧也都答对。右侧都没通过格式检查，整题
              0/20。
            </p>
          </Result>
          <h2>② 改一处，再判一次</h2>
          <label>
            模拟返回值
            <input className="field" value={value} onChange={(e) => edit(e.target.value)} />
          </label>
          <div className="g-buttons">
            <button onClick={() => edit(expected + '|J99')}>合法但错误的编号</button>
            <button onClick={() => edit(row.expected)}>填入参考结果</button>
            <button onClick={() => edit(undefined)}>恢复实测输出</button>
          </div>
          <Result title="推演 · 首个未通过的检查">
            <p>
              {!format
                ? '格式错误。必须有一个竖线，右侧为大写字母加数字。'
                : source !== ref
                  ? '来源错误。能解析，但材料没有给出 ' + source + '。'
                  : desk !== expected
                    ? '结论无支持。该来源对应的是' + expected + '。'
                    : '本题通过。格式、来源、受理点三项都匹配。'}
            </p>
          </Result>
        </>
      )}
    </>
  )
}
const demos = {
  graph: Graph,
  skills: Skills,
  harness: Harness,
  neighbors: Neighbors,
  mcp: Mcp,
  agent: Agent,
  prompt: Prompt,
  diagnose: Diagnose,
}
export default function Workshop({ id }: { id: string }) {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const [round, reset] = useState(0)
  const View = demos[id as keyof typeof demos]
  return (
    <fieldset className="bench" disabled={!ready} aria-busy={!ready}>
      <legend className="sr-only">实验操作与结果</legend>
      {!ready && <p role="status">正在准备实验，启用 JavaScript 后即可操作。</p>}
      <View key={round} />
      <div className="g-buttons">
        <button onClick={() => reset(round + 1)}>重置实验</button>
      </div>
    </fieldset>
  )
}
