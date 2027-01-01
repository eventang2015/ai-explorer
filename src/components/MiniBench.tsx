import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'

export function Choice({
  label,
  labels,
  value,
  pick,
  group,
}: {
  label: string
  labels: string[]
  value: number
  pick: (i: number) => void
  group?: number
}) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="g-buttons">
        {labels.map((s, i) => (
          <button
            key={s}
            type="button"
            data-group={group}
            data-choice={i}
            aria-pressed={i === value}
            onClick={() => pick(i)}
          >
            {s}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function Trail({ items }: { items: string[] }) {
  return (
    <div className="mini-trail">
      {items.map((s, i) => (
        <Fragment key={i + s}>
          {i > 0 && <span aria-hidden="true">→</span>}
          <b>{s}</b>
        </Fragment>
      ))}
    </div>
  )
}

export function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <dl>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Meters({
  bars,
  max,
  unit = ' 票',
}: {
  bars: [string, number][]
  max?: number
  unit?: string
}) {
  const total = max ?? bars.reduce((sum, [, v]) => sum + v, 0)
  return (
    <div className="mini-meters">
      {bars.map(([label, n]) => (
        <div key={label} className="mini-bar">
          <span>{label}</span>
          <span className="mini-fill" aria-hidden="true">
            <i style={{ width: (n * 100) / Math.max(1, total) + '%' }} />
          </span>
          <b>
            {n}
            {unit}
          </b>
        </div>
      ))}
    </div>
  )
}

export function MiniBench({
  id,
  title,
  task,
  pass,
  reset,
  controls,
  children,
  extension,
}: {
  id: string
  title: string
  task: string
  pass: boolean
  reset: () => void
  controls: ReactNode
  children: ReactNode
  extension?: ReactNode
}) {
  const [ready, enable] = useState(false)
  const [previous, save] = useState('')
  const [round, restart] = useState(0)
  const result = useRef<HTMLDivElement>(null)
  useEffect(() => enable(true), [])
  useEffect(() => {
    if (pass)
      result.current
        ?.closest('[data-primer-lab]')
        ?.dispatchEvent(new CustomEvent('ae:task', { bubbles: true, detail: { id, pass: true } }))
  }, [id, pass])
  return (
    <>
      <p className="eyeline">动手试试　/　浏览器模拟 · 无需模型</p>
      <h2>{title}</h2>
      <p className="mini-instruction">{task}</p>
      <div className="mini-layout" data-view={id === '0.02' ? 'sampling' : undefined}>
        <fieldset key={round} className="mini-inputs" aria-label="实验操作" disabled={!ready}>
          {controls}
        </fieldset>
        <div
          ref={result}
          className="mini-results"
          role="region"
          aria-label="实验结果"
          aria-live="polite"
          aria-atomic="true"
          tabIndex={-1}
        >
          {children}
        </div>
      </div>
      <div className="g-buttons">
        <button
          type="button"
          data-compare
          disabled={!ready}
          onClick={() => {
            const inputs = result.current?.previousElementSibling
            const choices = Array.from(
              inputs?.querySelectorAll<HTMLElement>('button[aria-pressed="true"],input:checked') ??
                [],
              (el) =>
                el.getAttribute('aria-label') || el.closest('label')?.innerText || el.innerText,
            )
            const readings = Array.from(
              result.current?.querySelectorAll<HTMLElement>('dl,.mini-meters,strong') ?? [],
              (el) => el.innerText.trim(),
            )
            save([...choices, ...readings].join(' · ').replace(/\n+/g, ' · '))
          }}
        >
          保留这次结果
        </button>
        <button
          type="button"
          data-reset
          disabled={!ready}
          onClick={() => {
            reset()
            restart((r) => r + 1)
            save('')
          }}
        >
          <RotateCcw size={15} aria-hidden="true" />
          恢复初始条件
        </button>
      </div>
      <div className="mini-previous" role="status">
        {previous && '上一次 · ' + previous}
      </div>
      {extension && (
        <fieldset
          className="inside"
          disabled={!ready}
          key={'extension' + round}
          aria-label="继续实验"
        >
          {extension}
        </fieldset>
      )}
    </>
  )
}
