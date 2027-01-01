import { useEffect, useRef, useState } from 'react'
import { applied, type AppliedExercise } from '../data/applied'
import { read, save } from '../lib/learn'
import './applied.css'

export default function Applied({ id }: { id: string }) {
  const challenge = applied[id]
  return challenge ? <Attempt key={id} id={id} challenge={challenge} /> : null
}

function Attempt({ id, challenge }: { id: string; challenge: AppliedExercise }) {
  const box = useRef<HTMLDetailsElement>(null)
  const initial = () => challenge.fields.map((f) => f.value)
  const [values, change] = useState(initial)
  const [openedHint, reveal] = useState(false)
  const [history, remember] = useState('')
  const [checked, mark] = useState(false)
  const [ready, enable] = useState(false)
  useEffect(() => {
    const open = () => {
      if (window.location.hash === '#applied' && box.current) box.current.open = true
    }
    const refresh = () => {
      const p = read(id)
      remember(
        p.applied
          ? p.appliedHint
            ? '已借提示完成'
            : '曾经完成'
          : p.appliedHint
            ? '已借提示'
            : '待尝试',
      )
    }
    open()
    refresh()
    enable(true)
    window.addEventListener('hashchange', open)
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('ae:update', refresh)
    return () => {
      window.removeEventListener('hashchange', open)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('ae:update', refresh)
    }
  }, [id])
  const result = challenge.evaluate(values)
  return (
    <details id="applied" ref={box} className="applied-lab" data-ready={ready}>
      <summary>
        换个场景动手 · {challenge.title} <small data-applied-history="">{history}</small>
      </summary>
      <div className="ap-body">
        <p>{challenge.goal}</p>
        <fieldset disabled={!ready}>
          <legend>调整条件</legend>
          {challenge.fields.map((f, i) => {
            const v = values[i]
            function set(s: string) {
              mark(false)
              change(values.map((old, n) => (i === n ? s : old)))
            }
            return (
              <label key={i} className={f.kind === 'switch' ? 'ap-toggle' : ''}>
                <span>
                  {f.label}
                  {f.kind === 'range' ? ' · ' + v : ''}
                </span>
                {f.kind === 'switch' ? (
                  <input
                    type="checkbox"
                    data-field={i}
                    checked={v === '1'}
                    onChange={(e) => set(e.target.checked ? '1' : '0')}
                  />
                ) : f.kind === 'choice' ? (
                  <select data-field={i} value={v} onChange={(e) => set(e.target.value)}>
                    {f.options.map((item, n) => (
                      <option value={n} key={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                ) : f.kind === 'range' ? (
                  <input
                    data-field={i}
                    type="range"
                    value={v}
                    min={f.min}
                    max={f.max}
                    step={f.step}
                    onChange={(e) => set(e.target.value)}
                  />
                ) : (
                  <input
                    type={f.kind}
                    autoComplete="off"
                    step={f.kind === 'number' ? 'any' : undefined}
                    maxLength={f.kind === 'text' ? 64 : undefined}
                    data-field={i}
                    value={v}
                    onChange={(e) => set(e.target.value)}
                  />
                )}
              </label>
            )
          })}
        </fieldset>
        <div className="ap-view" aria-live="polite">
          {result.view.map((v, i) => (
            <div key={i}>{v}</div>
          ))}
        </div>
        <div className="ap-actions">
          <button
            disabled={!ready}
            type="button"
            onClick={() => {
              mark(true)
              if (result.pass) save(id, { applied: true })
            }}
          >
            核验这次操作
          </button>
          <button
            disabled={!ready}
            type="button"
            aria-expanded={openedHint}
            onClick={() => {
              if (!openedHint) save(id, { appliedHint: true })
              reveal(!openedHint)
            }}
          >
            {openedHint ? '收起线索' : '借一条线索'}
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => {
              mark(false)
              change(initial())
              reveal(false)
            }}
          >
            重设条件
          </button>
        </div>
        {openedHint && <p>线索 · {challenge.hint}</p>}
        <div role="status" data-done={checked && result.pass}>
          {checked && (
            <p>
              <strong>{result.pass ? '通过 · ' : '再试一次 · '}</strong>
              {result.feedback}
            </p>
          )}
        </div>
      </div>
    </details>
  )
}
