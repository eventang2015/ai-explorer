import { useEffect, useRef, useState } from 'react'
import { cases, same, evidenceClues, type Case } from '../data/unknown'
import { read, save } from '../lib/learn'
import './unknown.css'

type Actions = { pass: (ok: boolean) => boolean; hint: () => void }
export default function UnknownLab({ id }: { id: string }) {
  const box = useRef<HTMLDetailsElement>(null)
  const [loaded, ready] = useState(false)
  const [history, describe] = useState('')
  const [saved, storage] = useState(true)
  const q = cases[id]
  useEffect(() => {
    const anchor = () => {
      if (location.hash === '#unknown' && box.current) box.current.open = true
    }
    const refresh = () => {
      const p = read(id)
      const state = p.unknown
        ? id === '0.06'
          ? '已交自评'
          : p.unknownHint
            ? '借助提示完成'
            : '已完成'
        : p.unknownTries
          ? '待修复'
          : p.unknownHint
            ? '已借提示'
            : '尚未尝试'
      describe(state + (p.unknownTries ? ' · 已核对 ' + p.unknownTries + ' 次' : ''))
    }
    anchor()
    refresh()
    ready(true)
    window.addEventListener('hashchange', anchor)
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('ae:update', refresh)
    return () => {
      window.removeEventListener('hashchange', anchor)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('ae:update', refresh)
    }
  }, [id])
  const hint = () => storage(save(id, { unknownHint: true }))
  function pass(ok: boolean) {
    const current = read(id)
    const wrote = save(id, {
      unknown: ok || !!current.unknown,
      unknownTries: (current.unknownTries ?? 0) + 1,
    })
    storage(wrote)
    return wrote
  }
  if (!q && id !== '0.06') return null
  return (
    <details id="unknown" className="unknown-lab" data-ready={loaded} ref={box}>
      <summary>
        {q ? '陌生样本 · ' + q.title : '开放毕业设计 · 自选一个真实问题'}{' '}
        <small data-unknown-summary="">{history}</small>
      </summary>
      <fieldset disabled={!loaded}>
        <legend>本页模拟 · 只保存进度，不保存输入</legend>
        {q ? (
          <Workshop key={id} clue={evidenceClues[id]} q={q} hint={hint} pass={pass} />
        ) : (
          <Project hint={hint} pass={pass} />
        )}
        {!saved && <p role="alert">进度未能保存，请保留本页。</p>}
      </fieldset>
    </details>
  )
}
function Workshop({ q, hint, pass, clue }: Actions & { q: Case; clue: string }) {
  const [guess, write] = useState('')
  const [locked, lock] = useState(false)
  const [help, show] = useState(false)
  const [values, set] = useState(q.fields.map((f) => f.initial))
  const [tested, test] = useState(false)
  const [evidence, fill] = useState('')
  const [status, tell] = useState('')
  const [finished, finish] = useState(false)
  const result = q.trial(values.map((v) => v.normalize('NFKC').trim()))
  function clear() {
    test(false)
    fill('')
    tell('')
    finish(false)
  }
  function reset() {
    clear()
    write('')
    lock(false)
    show(false)
    set(q.fields.map((f) => f.initial))
  }
  function attempt() {
    test(true)
    tell('')
    if (result.failure) pass(false)
  }
  function verify() {
    const ok = same(evidence, result.answer)
    pass(ok)
    finish(ok)
    tell(ok ? '证据吻合。' + result.why : '证据还对不上。' + clue)
  }
  return (
    <>
      <h3>① 先猜原来的结果</h3>
      <p>{q.setup}</p>
      <label>
        {q.predict}
        <input
          data-guess=""
          maxLength={48}
          value={guess}
          autoComplete="off"
          readOnly={locked}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      {!locked ? (
        <button type="button" data-lock="" disabled={!guess.trim()} onClick={() => lock(true)}>
          记下预测并运行
        </button>
      ) : (
        <>
          <p className="unknown-readout" role="status">
            {same(guess, q.expected) ? '预测吻合。' : '对照你的预测。'}
            {q.observed}
          </p>
          <h3>② 自己改条件</h3>
          <p>{q.goal}</p>
          {q.fields.map((f, i) => {
            function update(v: string) {
              set(values.map((s, j) => (i === j ? v : s)))
              clear()
            }
            return (
              <label key={i}>
                {f.label}
                {f.options ? (
                  <select data-u={i} value={values[i]} onChange={(e) => update(e.target.value)}>
                    {f.options.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    data-u={i}
                    autoComplete="off"
                    maxLength={80}
                    value={values[i]}
                    onChange={(e) => update(e.target.value)}
                  />
                )}
              </label>
            )
          })}
          <button
            type="button"
            data-run=""
            onClick={attempt}
            disabled={values.some((v) => !v.trim()) || finished}
          >
            运行新方案
          </button>
          <button
            type="button"
            aria-expanded={help}
            data-clue=""
            onClick={() => {
              if (!help) hint()
              show(!help)
            }}
          >
            {help ? '收起线索' : '需要一条线索'}
          </button>
          {help && <p>{q.hint}</p>}
          <div role="status" data-trace="">
            {tested && (
              <p className="unknown-readout">
                {result.trace} {result.failure}
              </p>
            )}
          </div>
          {tested && !result.failure && (
            <>
              <h3>③ 核对这一次的证据</h3>
              <label>
                {result.ask}
                <input
                  data-proof=""
                  maxLength={64}
                  autoComplete="off"
                  readOnly={finished}
                  value={evidence}
                  onChange={(e) => {
                    fill(e.target.value)
                    tell('')
                  }}
                />
              </label>
              <button
                type="button"
                data-verify=""
                disabled={!evidence.trim() || finished}
                onClick={verify}
              >
                核对证据
              </button>
              <p role="status" data-verified={finished}>
                {status}
              </p>
            </>
          )}
          <button type="button" data-restart="" onClick={reset}>
            重练这份样本
          </button>
        </>
      )}
    </>
  )
}
function Project({ pass, hint }: Actions) {
  const [proposal, write] = useState('')
  const [risk, predict] = useState('')
  const [submitted, submit] = useState(false)
  const [repair, revise] = useState('')
  const [proof, cite] = useState('')
  const [rating, rate] = useState('')
  const [reason, reflect] = useState('')
  const [help, show] = useState(false)
  const [done, finish] = useState(false)
  const event = '系统说「处理好了」，原始来源却没有那条记录，用户要求马上再来一次。'
  const score = ['', '仍缺依据', '可以演示，尚有风险', '给出了能复测的证据和边界']
  function download() {
    const notes = [
      '# 我的 AI 应用设计',
      '## 初稿',
      proposal,
      '## 事前预测',
      risk,
      '## 临时情况',
      event,
      '## 方案修改',
      repair,
      '## 可复核证据',
      proof,
      '## 我的自评',
      score[+rating],
      reason,
      '个人设计练习，未经过模型或真实业务系统验收。',
    ].join('\n\n')
    const link = document.createElement('a')
    const href = URL.createObjectURL(new Blob([notes], { type: 'text/markdown;charset=utf-8' }))
    link.href = href
    link.download = 'ai-explorer-project.md'
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(href), 2000)
  }
  return (
    <>
      <h3>先画自己的方案</h3>
      <p>
        想一个身边真实的麻烦。自己决定谁会用、交付什么、哪一步值得用模型，也可以不用模型。用一段话或箭头写出能交给同伴试做的方案。只填虚构资料，离开前请下载。
      </p>
      <label>
        我的问题和初稿
        <textarea
          data-proposal=""
          rows={6}
          maxLength={5000}
          readOnly={submitted}
          value={proposal}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <label>
        事前预测 · 最容易在哪一步失败，使用者会看到什么？
        <textarea
          data-risk=""
          rows={3}
          maxLength={2000}
          readOnly={submitted}
          value={risk}
          onChange={(e) => predict(e.target.value)}
        />
      </label>
      {!submitted ? (
        <button
          type="button"
          data-present=""
          disabled={!proposal.trim() || !risk.trim()}
          onClick={() => submit(true)}
        >
          封存初稿，接收临时情况
        </button>
      ) : (
        <>
          <h3>换个条件，再交付一次</h3>
          <p className="unknown-readout">
            {event} 若只提供咨询，把「处理好了」换成一句查不到原文的承诺。
          </p>
          <label>
            我会怎样修改流程，哪些事要暂停？
            <textarea
              data-repair=""
              maxLength={3000}
              rows={4}
              value={repair}
              onChange={(e) => {
                revise(e.target.value)
                finish(false)
              }}
            />
          </label>
          <label>
            给同伴一个能复测的反例，写下要查的原件与预期结果
            <textarea
              data-cite=""
              maxLength={3000}
              rows={4}
              value={proof}
              onChange={(e) => {
                cite(e.target.value)
                finish(false)
              }}
            />
          </label>
          <button
            type="button"
            aria-expanded={help}
            data-clue=""
            onClick={() => {
              if (!help) hint()
              show(!help)
            }}
          >
            {help ? '收起示例' : '看一个别的场景'}
          </button>
          {help && (
            <p>
              例子 ·
              讲座报名超时，先按原报名号回查。重放同一请求两次，核对报名簿是否始终只有一条。查不到就让负责报名的人核实。
            </p>
          )}
          <h3>把评语留给下一次的自己</h3>
          <p>
            请同伴只读初稿试做，能否重现失败？按修订稿再试，哪里能证明结果变化？没试过的部分请明确写出。网页只记录你交了自评，不自动判定方案正确。
          </p>
          <label>
            自评
            <select
              data-rate=""
              value={rating}
              onChange={(e) => {
                rate(e.target.value)
                finish(false)
              }}
            >
              {score.map((s, i) => (
                <option value={i || ''} key={i}>
                  {s || '选择你目前的判断'}
                </option>
              ))}
            </select>
          </label>
          <label>
            给出理由和下一步要验证的事
            <textarea
              data-reason=""
              maxLength={2000}
              rows={3}
              value={reason}
              onChange={(e) => {
                reflect(e.target.value)
                finish(false)
              }}
            />
          </label>
          <button
            type="button"
            data-review=""
            disabled={done || ![repair, proof, rating, reason].every((v) => v.trim())}
            onClick={() => {
              pass(true)
              finish(true)
            }}
          >
            记录自评
          </button>
          {done && (
            <>
              <p role="status">已填写自评。请下载保存初稿、预测、修订与评语。</p>
              <button type="button" data-project-download="" onClick={download}>
                下载设计稿（Markdown）
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              submit(false)
              finish(false)
            }}
          >
            返回初稿继续改
          </button>
        </>
      )}
    </>
  )
}
