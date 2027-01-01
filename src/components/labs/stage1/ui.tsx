import { useState, type ReactNode } from 'react'

export const fmt = (n: number, decimals = 3) => Number(n.toFixed(decimals)).toString()
export const vec = (v: number[], decimals = 3) => '[' + v.map((n) => fmt(n, decimals)).join(', ') + ']'
export const pct = (n: number) => (n > 0 && n < 0.0001 ? '低于 0.01%' : fmt(n * 100, 2) + '%')
export const replace = <T,>(arr: T[], i: number, v: T) => arr.map((x, j) => (i === j ? v : x))

type SliderProps = {
  label: string
  min: number
  max: number
  step?: number
  value: number
  change: (v: number) => void
  unit?: string
}

export function Slider({ label, min, max, step = 1, value, change, unit = '' }: SliderProps) {
  return (
    <label className="fx-slider">
      <span className="fx-line fx-between">
        {label}
        <span className="fx-accent">
          {value}
          {unit}
        </span>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => change(e.currentTarget.valueAsNumber)}
      />
    </label>
  )
}

export function TextBox({
  label,
  value,
  change,
}: {
  label: string
  value: string
  change: (v: string) => void
}) {
  return (
    <label className="fx-slider">
      {label}
      <input type="text" maxLength={96} value={value} onChange={(e) => change(e.currentTarget.value)} />
    </label>
  )
}

export function Bar({ value, alt = false }: { value: number; alt?: boolean }) {
  return (
    <div className="fx-meter" aria-hidden="true">
      <div
        className={alt ? 'fx-secondary' : ''}
        style={{ width: Math.max(0, Math.min(value, 1)) * 100 + '%' }}
      />
    </div>
  )
}

export function Layout({ controls, children }: { controls: ReactNode; children: ReactNode }) {
  return (
    <div className="fx-grid">
      <div className="fx-stack fx-panel">{controls}</div>
      <div className="fx-stack">{children}</div>
    </div>
  )
}

export function Forecast({ ask, choices }: { ask: string; choices: string[] }) {
  const [guess, setGuess] = useState('')
  return (
    <div className="fx-forecast">
      <span>{ask}</span>
      {choices.map((s) => (
        <button key={s} aria-pressed={guess === s} onClick={() => setGuess(s === guess ? '' : s)}>
          {s}
        </button>
      ))}
      {guess && <span className="fx-accent">我的预判 · {guess}</span>}
    </div>
  )
}

export function Stepper({
  at,
  max,
  go,
  label,
}: {
  at: number
  max: number
  go: (n: number) => void
  label: string
}) {
  return (
    <div className="fx-steps">
      <button disabled={!at} onClick={() => go(0)}>
        回起点
      </button>
      <button disabled={!at} onClick={() => go(at - 1)}>
        上一步
      </button>
      <button className="fx-action" disabled={at >= max} onClick={() => go(at + 1)}>
        {label}
      </button>
      <button disabled={at >= max} onClick={() => go(max)}>
        到最后
      </button>
    </div>
  )
}
