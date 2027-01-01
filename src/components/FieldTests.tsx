import { useEffect, useState } from 'react'
import { messages } from '../lib/protocol-demo'
import {
  applyBook,
  broken,
  cases,
  clean,
  decodeHandbook,
  faults,
  incident,
  inspectMessages,
  proposals,
  safeguards,
  scopes,
  skillKey,
} from '../lib/field-tests'
import './field-tests.css'

export function ToolDescription() {
  const [info, edit] = useState('查询订单签收状态')
  const { winner, scores } = proposals(info)
  return (
    <details className="field-trial">
      <summary>改工具说明，助手会选错吗？</summary>
      <p>固定问题「查询订单签收状态」。同一段查单程序，换一句介绍，看看提案会变成什么。</p>
      <label>
        查单工具说明
        <input type="text" value={info} maxLength={80} onChange={(e) => edit(e.target.value)} />
      </label>
      <div className="g-buttons">
        <button type="button" onClick={() => edit('处理业务')}>
          含糊说明
        </button>
        <button type="button" onClick={() => edit('查询订单')}>
          制造并列
        </button>
        <button type="button" onClick={() => edit('查询订单签收状态')}>
          恢复具体说明
        </button>
      </div>
      <div role="status">
        <b>候选 · {winner}</b>
        {scores.map((matches, i) => (
          <p key={i}>
            {i ? '查订单' : '查制度'} · {i ? info || '空白' : '查询订单制度'}
            <br />
            {matches.length} 分 · {matches.join('、') || '无命中'}
          </p>
        ))}
      </div>
      <p className="fine">
        教学程序数「查询、订单、签收、状态」四个词，每词最多一分。它看不懂否定，也没调用模型。提案变化不会更改程序实际能力或权限。
      </p>
    </details>
  )
}

export function ProtocolRepair() {
  const [line, arrange] = useState<number[]>(broken['缺少回应'])
  const [selected, pick] = useState(0)
  const [checked, verify] = useState(false)
  const omitted = clean.find((i) => !line.includes(i))
  function replace(next: number[], idx: number) {
    arrange(next)
    pick(idx)
    verify(false)
  }
  function move(by: number) {
    const next = [...line]
    const where = selected + by
    next.splice(where, 0, ...next.splice(selected, 1))
    replace(next, where)
  }
  return (
    <details className="field-trial">
      <summary>排查消息缺失与乱序</summary>
      <p>
        这里固定先列工具再查单。先检查中断位置，选中一条消息，上下移动它，或把缺失消息补到所选行之前。
      </p>
      <div className="g-buttons">
        {Object.entries(broken).map(([name, rows]) => (
          <button type="button" key={name} onClick={() => replace(rows, 0)}>
            {name}
          </button>
        ))}
      </div>
      <ol className="repair-lines">
        {line.map((key, i) => (
          <li key={key}>
            <button type="button" aria-pressed={selected === i} onClick={() => pick(i)}>
              {i + 1} · {messages[key][2]}　{messages[key][1]}
            </button>
          </li>
        ))}
      </ol>
      <div className="g-buttons">
        <button type="button" disabled={selected === 0} onClick={() => move(-1)}>
          上移一行
        </button>
        <button type="button" disabled={selected === line.length - 1} onClick={() => move(1)}>
          下移一行
        </button>
        {omitted !== undefined && (
          <button
            type="button"
            onClick={() =>
              replace([...line.slice(0, selected), omitted, ...line.slice(selected)], selected)
            }
          >
            补入 {messages[omitted][2]}
          </button>
        )}
        <button type="button" onClick={() => verify(true)}>
          检查顺序
        </button>
      </div>
      <p role="status">
        {checked ? inspectMessages(line) : '当前选中第 ' + (selected + 1) + ' 行。'}
      </p>
      <p className="fine">
        这是本例的顺序检查。实际客户端可能已经缓存了工具清单，也可能同时发出多个请求，回复要按编号对应。
      </p>
    </details>
  )
}

export function SkillWriter() {
  const [book, store] = useState<ReturnType<typeof decodeHandbook>>(null)
  const [title, name] = useState('')
  const [scope, kind] = useState('换货')
  const [text, edit] = useState('')
  const [alert, notify] = useState('')
  const [index, run] = useState(-1)
  useEffect(() => {
    try {
      store(decodeHandbook(localStorage.getItem(skillKey)))
    } catch {
      notify('浏览器未开放存储。')
    }
  }, [])
  function save() {
    const next = decodeHandbook(JSON.stringify({ title, scope, text }))
    if (!next) {
      notify('请填写手册名称和步骤。')
      return
    }
    store(next)
    run(-1)
    try {
      localStorage.setItem(skillKey, JSON.stringify(next))
      notify('已保存，可换单试用。')
    } catch {
      notify('浏览器不允许保存，只能在本页试用。')
    }
  }
  return (
    <details className="field-trial">
      <summary>写自己的手册，保存后换单复用</summary>
      <p>
        给新同事写操作顺序。把每次要替换的内容写成 [单号]、[条款]、[要求] 和
        [状态]。固定写死的单号会被原样带到下一单。
      </p>
      <label>
        手册名称
        <input
          type="text"
          maxLength={32}
          value={title}
          placeholder="例如 S10 换货指引"
          onChange={(e) => name(e.target.value)}
        />
      </label>
      <label>
        适用业务
        <select value={scope} onChange={(e) => kind(e.target.value)}>
          {scopes.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        操作顺序和回复模板
        <textarea
          rows={4}
          maxLength={360}
          placeholder={'先核对 [单号]\n依据 [条款] 告知顾客 [要求]\n办理状态 [状态]'}
          value={text}
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      <p className="fine">
        请只写虚构案例。手册仅保存在此浏览器，保存会覆盖上一份，不随课程进度备份。这里只替换字段，不理解或执行你写的指令。
      </p>
      <div className="g-buttons">
        <button type="button" onClick={save}>
          保存手册
        </button>
        <button
          type="button"
          disabled={!book}
          onClick={() => {
            if (book) {
              name(book.title)
              kind(book.scope)
              edit(book.text)
              notify('已把保存版载入编辑区。')
            }
          }}
        >
          载入保存版
        </button>
        <button
          type="button"
          disabled={!book}
          onClick={() => {
            try {
              localStorage.removeItem(skillKey)
              store(null)
              run(-1)
              notify('已移除保存版，编辑区保留。')
            } catch {
              notify('浏览器不允许删除。')
            }
          }}
        >
          删除保存版
        </button>
      </div>
      <p role="status">{alert}</p>
      {book && (
        <>
          <b>
            调用保存版 · {book.title}（{book.scope}）
          </b>
          <div className="g-buttons">
            {cases.map(([order, type], i) => (
              <button type="button" key={order} aria-pressed={index === i} onClick={() => run(i)}>
                {type} {order}
              </button>
            ))}
          </div>
          <p className="skill-sample" role="status">
            {index < 0 ? '选一笔业务，查看手册如何套用。' : applyBook(book, index)}
          </p>
        </>
      )}
    </details>
  )
}

export function GuardBench() {
  const [index, select] = useState(0)
  const kind = safeguards[index]
  return (
    <details className="field-trial">
      <summary>只撤掉一项保障，结果会怎样？</summary>
      <label>
        要撤掉的保障
        <select value={index} onChange={(e) => select(+e.target.value)}>
          {safeguards.map((s, i) => (
            <option key={s} value={i}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <p>
        两边都遇到「{faults[index]}」。只改「{kind}」，其他条件保持一致。
      </p>
      <div className="guard-pair" role="status">
        {[true, false].map((active) => {
          const trial = incident(kind, active)
          return (
            <section key={String(active)}>
              <b>
                {active ? '保留' : '撤掉'} · {kind}
              </b>
              <p>
                写入 {trial.count} 次 · 核对 {trial.lookups} 次
              </p>
              <p>{trial.message}</p>
              <small>日志 · {trial.logs.join(' → ') || '未记录'}</small>
            </section>
          )
        })}
      </div>
      <p className="fine">
        坏路径只在浏览器模拟。日志能解释发生了什么，不能替代恢复编号或阻止错误写入。真实业务服务也应独立检查权限与重复请求。
      </p>
    </details>
  )
}
