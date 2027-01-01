import { useState, useEffect } from 'react'
import { markAnswer, outcome } from '../lib/mastery'
import { read, save } from '../lib/learn'
import type { independent } from '../data/independent'
import './discovery.css'

type Q = (typeof independent)[string]
const directions = {
  multi: '选出所有成立的说法。',
  repair: '同时选出原因和补救办法。',
  match: '每行选一个，选项各用一次。',
  order: '依次点选，再点一次可移除。',
}
export default function Solo({
  id,
  q,
  review = false,
}: {
  id: string
  q: Q & { name?: string; back?: string }
  review?: boolean
}) {
  const field = review ? 'recap' : 'solo'
  const help = review ? 'recapHint' : 'soloHint'
  const match = q.kind === 'match',
    order = q.kind === 'order'
  const blank = () => (match ? q.slots!.map(() => -1) : [])
  const [picked, set] = useState<number[]>(blank)
  const [used, hint] = useState(false)
  const [ready, start] = useState(false)
  const [history, remember] = useState('')
  const [msg, tell] = useState('')
  const [done, pass] = useState(false)
  useEffect(() => {
    const refresh = () => {
      const r = read(id)
      remember(outcome(r, field))
    }
    refresh()
    start(true)
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [field, help, id])
  function update(v: number[]) {
    set(v)
    tell('')
    pass(false)
  }
  function grade() {
    const a = match || order ? picked : [...picked].sort((a, b) => a - b)
    if (!a.length || (match && a.includes(-1)) || (order && a.length !== q.items.length)) {
      tell('还有空位，请先完成选择。')
      return
    }
    if (new Set(a).size !== a.length) {
      tell('同一项用了两次。再看看各自能证明什么。')
      return
    }
    const bad = q.answer.findIndex((v, i) => a[i] !== v)
    const ok = bad === -1 && a.length === q.answer.length
    const wrong =
      match || order
        ? bad
        : (a.find((n) => !q.answer.includes(n)) ?? q.answer.find((n) => !a.includes(n)))
    const detail = wrong === undefined ? '' : q.diagnose?.[wrong]
    const feedback = ok
      ? q.why
      : detail ||
        (match
          ? '第 ' + (bad + 1) + ' 行还对不上，换个来源或角色试试。'
          : order
            ? '从第 ' + (bad + 1) + ' 步再想想，它需要的材料准备好了吗？'
            : a.some((n) => !q.answer.includes(n))
              ? '有一项超出了题目条件，看看有没有反例。'
              : '已选的都成立，还有遗漏。')
    const patch = markAnswer(read(id), field, ok, used)
    const status = ok ? outcome(patch, field) : '再试一次'
    const saved = save(id, { ...patch, visited: Date.now() })
    if (saved) remember(outcome(patch, field))
    tell(status + '。' + feedback + (saved ? '' : ' 本次未能保存。'))
    pass(ok)
  }
  return (
    <section id={review ? 'review-stop' : 'solo'} className="solo" data-kind={q.kind}>
      <p className="eyeline">
        {review ? '分组复习' : '独立挑战'}　/　
        <span data-history>{ready ? history : '读取中'}</span>
      </p>
      <h2>
        {q.name ||
          {
            order: '把过程排出来',
            match: '找出对应关系',
            repair: '找出问题，动手修正',
            multi: '哪些判断站得住？',
          }[q.kind]}
      </h2>
      <p>{q.ask}</p>
      <p className="fine">{directions[q.kind]}</p>
      <fieldset disabled={!ready}>
        <legend className="sr-only">{review ? '复习题' : '独立题'}</legend>
        {match ? (
          q.slots!.map((label, j) => (
            <label key={label}>
              {label}
              <select
                aria-label={label}
                value={picked[j]}
                onChange={(e) =>
                  update(picked.map((v, i) => (i === j ? Number(e.target.value) : v)))
                }
              >
                <option value={-1}>请选择</option>
                {q.items.map((x, i) => (
                  <option value={i} key={i}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
          ))
        ) : (
          <div className="pick-list">
            {q.items.map((x, i) => (
              <button
                data-item={i}
                type="button"
                key={i}
                aria-pressed={picked.includes(i)}
                onClick={() =>
                  update(picked.includes(i) ? picked.filter((n) => n !== i) : [...picked, i])
                }
              >
                {order && picked.includes(i) ? picked.indexOf(i) + 1 + ' · ' : ''}
                {x}
              </button>
            ))}
          </div>
        )}
        {order && picked.length > 0 && (
          <ol aria-label="当前顺序">
            {picked.map((i) => (
              <li key={i}>{q.items[i]}</li>
            ))}
          </ol>
        )}
        <div className="grade-row">
          <button type="button" className="grade" onClick={grade}>
            核对答案
          </button>
          <button
            type="button"
            onClick={() => {
              update(blank())
              hint(false)
            }}
          >
            重新尝试
          </button>
          {!used && (
            <button
              type="button"
              onClick={() => {
                hint(true)
                if (!done && save(id, { [help]: true })) remember(outcome(read(id), field))
              }}
            >
              我不确定
            </button>
          )}
        </div>
      </fieldset>
      <small className="fine">
        重试保留前面的尝试和提示记录。换一个场景再做，检验能否独立应用。
      </small>
      {used && (
        <p className="fine">
          {q.hint} <a href={q.back ? '/start/' + q.back + '/#task' : '#task'}>回实验验证 →</a>
        </p>
      )}
      <div role="status" data-cleared={done} className={msg ? 'reason' : ''}>
        {msg}
      </div>
    </section>
  )
}
