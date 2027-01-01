import { useState, type ReactNode } from 'react'
export type Field = [string, number, number | string[], number?, number?]
export function Panel({
  fields,
  compute,
  note = '教学模拟 · 数据只在浏览器中运算',
}: {
  fields: Field[]
  compute: (v: number[]) => string[]
  note?: string
}) {
  const [v, set] = useState(fields.map((f) => f[1]))
  const [baseline, pin] = useState<string[]>()
  const [step, show] = useState<number>()
  const rows = compute(v)
  function change(i: number, n: number) {
    set(v.map((x, j) => (i === j ? n : x)))
    show(undefined)
  }
  return (
    <div className="stack pad">
      <small>{note}</small>
      {fields.map(([label, , max, min = 0, by = 1], i) => (
        <div className="stack" key={label}>
          {Array.isArray(max) ? (
            <div className="row" role="group" aria-label={label}>
              <strong>{label}</strong>
              {max.map((name, k) => (
                <button
                  key={name}
                  className="chip"
                  aria-pressed={v[i] === k}
                  onClick={() => change(i, k)}
                >
                  {name}
                </button>
              ))}
            </div>
          ) : (
            <label className="stack">
              <strong>
                {label}　{v[i]}
              </strong>
              <input
                type="range"
                min={min}
                max={max}
                step={by}
                value={v[i]}
                onChange={(e) => change(i, e.target.valueAsNumber)}
              />
            </label>
          )}
        </div>
      ))}
      <div className="row">
        <button
          className="chip"
          onClick={() =>
            pin(
              baseline
                ? undefined
                : [
                    fields
                      .map(([l, , m], i) => l + ' ' + (Array.isArray(m) ? m[v[i]] : v[i]))
                      .join(' · '),
                    ...rows,
                  ],
            )
          }
        >
          {baseline ? '移除对照' : '保留本次对照'}
        </button>
        <button
          className="chip"
          onClick={() => show(step === undefined ? 1 : step >= rows.length ? undefined : step + 1)}
        >
          {step === undefined ? '单步查看' : step >= rows.length ? '结束单步' : '下一步'}
        </button>
      </div>
      <div aria-live="polite" className="stack">
        {rows.slice(0, step).map((r, i) => (
          <div key={i} className={i === 0 ? 'summary' : ''}>
            {r}
          </div>
        ))}
      </div>
      {baseline && (
        <div className="case stack">
          <b>上一次记录</b>
          {baseline.map((r, i) => (
            <div key={i}>{r}</div>
          ))}
        </div>
      )}
    </div>
  )
}
export function Events({
  actions,
  render,
}: {
  actions: string[]
  render: (events: string[]) => ReactNode
}) {
  const [events, set] = useState<string[]>([])
  return (
    <div className="stack pad">
      <small>本地回放 · 按顺序添加事件</small>
      <div className="row">
        {actions.map((a) => (
          <button className="chip" key={a} onClick={() => set([...events, a])}>
            {a}
          </button>
        ))}
        <button className="chip" disabled={!events.length} onClick={() => set(events.slice(0, -1))}>
          撤回一步
        </button>
      </div>
      <div className="stack" aria-live="polite">
        {render(events)}
      </div>
    </div>
  )
}
