import { useEffect, useState } from 'react'
import { groups, traceCase, caseIds } from '../lib/clinic'
import { read, save } from '../lib/learn'
import './atlas.css'
export default function Clinic() {
  const [group, change] = useState(0)
  const [variant, choose] = useState(0)
  const [stage, inspect] = useState(-1)
  const [seen, mark] = useState<number[]>([])
  const [why, select] = useState(-1)
  const [fix, apply] = useState(-1)
  const [done, record] = useState<string[]>([])
  const [ready, enable] = useState(false)
  const [feedback, say] = useState('')
  const g = groups[group],
    before = traceCase(group, variant)
  const [after, setAfter] = useState(-1)
  const id = group + '-' + variant
  function reset(k: number, v: number) {
    change(k)
    choose(v)
    inspect(-1)
    select(-1)
    apply(-1)
    say('')
    mark([])
    setAfter(-1)
  }
  useEffect(() => {
    function reload() {
      record(read('0.05').diagnoses ?? [])
    }
    function load() {
      const param = Number(new URLSearchParams(location.search).get('case'))
      reset([0, 1, 2].includes(param) ? param : 0, 0)
    }
    load()
    reload()
    enable(true)
    window.addEventListener('storage', reload)
    window.addEventListener('pageshow', reload)
    window.addEventListener('popstate', load)
    return () => {
      window.removeEventListener('storage', reload)
      window.removeEventListener('pageshow', reload)
      window.removeEventListener('popstate', load)
    }
  }, [])
  const repaired = after >= 0
  const current = traceCase(group, variant, after)
  function check() {
    if (why < 0 || fix < 0) return say('先选第一次出现偏差的位置，再决定怎样处理。')
    if (!seen.includes(why) || (why > 0 && !seen.includes(why - 1)))
      return say('请先打开你选的这一步和它的上一步，对照交接内容。第一步只需看它本身。')
    if (why !== before.fault)
      return say(
        why < before.fault
          ? '这里的记录还正常。沿着材料再往后查。'
          : '这一步已受影响。往前找第一个变得不对的地方。',
      )
    if (fix !== why)
      return say(
        '找到了第一处偏差，但这个修改没解决它。重放后仍然是「' +
          traceCase(group, variant, fix).reply +
          '」',
      )
    setAfter(fix)
    const next = [...new Set([...(read('0.05').diagnoses ?? done), id])]
    record(next)
    const saved = save('0.05', { diagnoses: next })
    say('已核对。' + g.steps[why][4] + (saved ? '' : ' 本次仅保留在页面内。'))
  }
  return (
    <fieldset className="atlas clinic" disabled={!ready}>
      <legend className="sr-only">模拟诊断台</legend>
      <div className="atlas-tabs">
        {groups.map((row, i) => (
          <button
            key={i}
            aria-pressed={group === i}
            onClick={() => {
              reset(i, 0)
              history.pushState({}, '', '?case=' + i)
            }}
          >
            {row.name}
          </button>
        ))}
      </div>
      <div className="pane">
        <div className="case-strip">
          {g.steps.map((_, i) => (
            <button
              key={i}
              data-case={i}
              aria-pressed={variant === i}
              onClick={() => reset(group, i)}
            >
              样例 {i + 1}
              {done.includes(group + '-' + i) ? ' ✓' : ''}
            </button>
          ))}
          <small>
            已解决 {done.length} / {caseIds.length}
          </small>
        </div>
        <p>{g.request}</p>
        <p className="symptom">观察到　{before.reply}</p>
        <h2>1　沿途检查哪一步先出了问题</h2>
        <p className="fine">
          同一现象有五种原因。每个样例只改一个条件。空白记录可能只是上一步出错的后果。
        </p>
        <div className="stage-row">
          {g.steps.map(([name], i) => (
            <button
              key={i}
              data-stage={i}
              aria-pressed={stage === i}
              onClick={() => {
                inspect(i)
                mark([...new Set([...seen, i])])
              }}
            >
              <small>
                {i + 1} {seen.includes(i) ? '✓' : '→'}
              </small>
              {name}
            </button>
          ))}
        </div>
        <div className="trace-box" aria-live="polite">
          {stage < 0 ? (
            '点一个环节，查看正常情况下应该看到什么，再对照这次记录。'
          ) : (
            <>
              <b>{g.steps[stage][0]}</b>
              <p>预期　{g.steps[stage][1]}</p>
              <p>实际　{before.rows[stage].record}</p>
              {repaired && <p>处理后　{current.rows[stage].record}</p>}
            </>
          )}
        </div>
        <h2>2　选出原因，重放同一条请求</h2>
        <label>
          最早的偏差
          <select
            disabled={repaired}
            data-why-stage
            value={why}
            onChange={(e) => {
              select(+e.target.value)
              say('')
            }}
          >
            <option value={-1}>请选择环节</option>
            {g.steps.map((s, i) => (
              <option key={i} value={i}>
                {s[0]}
              </option>
            ))}
          </select>
        </label>
        <label>
          准备怎样处理
          <select
            disabled={repaired}
            data-fix
            value={fix}
            onChange={(e) => {
              apply(+e.target.value)
              say('')
            }}
          >
            <option value={-1}>请选择处理方式</option>
            {[3, 0, 4, 2, 1].map((i) => (
              <option key={i} value={i}>
                {g.steps[i][3]}
              </option>
            ))}
          </select>
        </label>
        {fix >= 0 && <p className="fine">你的处理　{g.steps[fix][3]}</p>}
        <div className="g-buttons">
          <button disabled={repaired} aria-pressed={true} onClick={check}>
            应用并重放
          </button>
          <button onClick={() => reset(group, variant)}>重查本例</button>
        </div>
        <div role="status" data-repaired={repaired}>
          {feedback}
          {repaired && (
            <div className="trace-box">
              <b>重放结果</b>
              <p>{current.reply}</p>
              <p>可以再点上方环节核实处理前后的变化。</p>
            </div>
          )}
        </div>
        <div className="g-links">
          <a href={'/start/' + g.lesson + '/#task'}>回课程验证</a>
          <button
            onClick={() => {
              reset(group, (variant + 1) % 5)
              document.querySelector('.case-strip')?.scrollIntoView({ block: 'start' })
            }}
          >
            换一份记录 ↑
          </button>
        </div>
      </div>
    </fieldset>
  )
}
