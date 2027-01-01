import { Fragment, useState } from 'react'
import { attend } from './math'
import { Mixing, Transformer } from './figures'
import { Bar, Forecast, Layout, Slider, fmt, pct, replace, vec } from './ui'

const marks = ['摔坏', '换货', '？']
const qs = [
    [1, 0],
    [0, 1],
    [1, 0],
  ],
  ks = [
    [2, 0],
    [0, 2],
    [1, 1],
  ],
  vs = [
    [2, 0],
    [0, 1],
    [0, 0],
  ]

export function QKV() {
  const [q, setQ] = useState([1, 0]),
    [k, setK] = useState(2),
    [v, setV] = useState(2)
  const keys = [
      [k, 0],
      [0, 2],
    ],
    values = [
      [v, 0],
      [0, 1],
    ]
  const a = attend(q, keys, values)
  return (
    <div className="fx-stack">
      <Forecast ask="把默认查询改为 [1, 1]，哪一项权重更大？" choices={['摔坏', '换货', '相等']} />
      <Layout
        controls={
          <>
            <b>查询 Q · {vec(q)}</b>
            {q.map((n, i) => (
              <Slider
                key={i}
                label={'查询第 ' + (i + 1) + ' 维'}
                min={-2}
                max={2}
                step={0.5}
                value={n}
                change={(v) => setQ(replace(q, i, v))}
              />
            ))}
            <b>只调整「摔坏」</b>
            <Slider label="键 K₁ 第一维" min={-2} max={3} value={k} change={setK} />
            <Slider label="值 V₁ 第一维" min={-2} max={3} value={v} change={setV} />
            <span className="fx-note">初始权重约 [0.804, 0.196]，初始输出约 [1.609, 0.196]。</span>
          </>
        }
      >
        <Mixing weights={a.weights} values={values} />
        {keys.map((key, i) => (
          <div className="fx-result fx-stack" key={i}>
            <div className="fx-line fx-between">
              <b>{marks[i]}</b>
              <span>
                K {vec(key)} · V {vec(values[i])}
              </span>
            </div>
            <div>
              点积 {q[0]} × ({key[0]}) + {q[1]} × {key[1]} = {a.scores[i]}
              <br />
              缩放 {a.scores[i]} ÷ √2 ≈ {fmt(a.scaled[i])}
            </div>
            <div>
              <span className={i ? 'fx-alt' : 'fx-accent'}>权重 {pct(a.weights[i])}</span>
              <Bar value={a.weights[i]} alt={!!i} />
            </div>
          </div>
        ))}
        <div className="fx-panel" aria-live="polite">
          加权求和 · 两个维度分别算
          <div>
            {fmt(a.weights[0])} × {vec(values[0])} + {fmt(a.weights[1])} × {vec(values[1])}
          </div>
          <b className="fx-accent">输出 ≈ {vec(a.output)}</b>
        </div>
      </Layout>
    </div>
  )
}

const base = [qs, ks, vs]
const names = ['查询 Q', '键 K', '值 V']
export function Heatmap() {
  const [params, setParams] = useState(base)
  const [kind, setKind] = useState(0),
    [pos, setPos] = useState(2),
    [mask, setMask] = useState(true)
  const rows = params[0].map((q, i) => attend(q, params[1], params[2], mask ? i + 1 : 3))
  const originals = qs.map((q, i) => attend(q, ks, vs, mask ? i + 1 : 3))
  const selected = params[kind][pos]
  const modify = (i: number, n: number) =>
    setParams(replace(params, kind, replace(params[kind], pos, replace(selected, i, n))))
  return (
    <div className="fx-stack">
      <Forecast ask="只改「摔坏」的值，哪些结果可能改变？" choices={['权重', '输出', '两者']} />
      <Layout
        controls={
          <>
            <b>选择要改的向量</b>
            <div className="fx-line">
              {names.map((s, i) => (
                <button key={s} aria-pressed={kind === i} onClick={() => setKind(i)}>
                  {s}
                </button>
              ))}
            </div>
            <div className="fx-line">
              {marks.map((s, i) => (
                <button key={s} aria-pressed={pos === i} onClick={() => setPos(i)}>
                  {s}
                </button>
              ))}
            </div>
            <div>
              {marks[pos]} · {names[kind]} {vec(base[kind][pos])} → {vec(selected)}
            </div>
            {selected.map((n, i) => (
              <Slider
                key={i}
                label={'第 ' + (i + 1) + ' 维'}
                value={n}
                min={-2}
                max={3}
                change={(v) => modify(i, v)}
              />
            ))}
            <div className="fx-line">
              <button onClick={() => setParams(base)}>还原所有向量</button>
              <label>
                <input
                  type="checkbox"
                  checked={mask}
                  onChange={(e) => setMask(e.currentTarget.checked)}
                />{' '}
                遮住未来
              </label>
            </div>
            <span className="fx-note">切换选项保留改动。做单变量对照前先还原向量。</span>
          </>
        }
      >
        <b>注意力权重 · 每一行合计约为 1</b>
        <div className="fx-cells" style={{ gridTemplateColumns: 'repeat(4,minmax(0,1fr))' }}>
          <span className="fx-note">Q ＼ K</span>
          {marks.map((s) => (
            <span key={s}>{s}</span>
          ))}
          {rows.map((r, i) => (
            <Fragment key={i}>
              <span>{marks[i]}</span>
              {r.weights.map((w, j) => {
                const changed = Math.abs(w - originals[i].weights[j]) > 1e-10
                return (
                  <span
                    key={j}
                    className="fx-value"
                    style={{
                      background: 'color-mix(in srgb,var(--fx-main) ' + 42 * w + '%,var(--fx-panel))',
                    }}
                  >
                    {mask && j > i ? '遮住' : fmt(w)}
                    {changed ? '*' : ''}
                  </span>
                )
              })}
            </Fragment>
          ))}
        </div>
        <span className="fx-note">深浅对应权重，星号标记与同一遮罩下初始权重不同的格子。</span>
        <div className="fx-result fx-stack" aria-live="polite">
          <b>混合输出 · 初始 → 当前</b>
          {rows.map((r, i) => (
            <div className="fx-line fx-between" key={i}>
              <span>{marks[i]}</span>
              <span>
                {vec(originals[i].output)} → <b className="fx-alt">{vec(r.output)}</b>
              </span>
            </div>
          ))}
        </div>
        <Transformer positions={marks} rows={rows} />
        <details>
          <summary>查看三组向量</summary>
          {marks.map((s, i) => (
            <div key={i}>
              {s} · Q {vec(params[0][i])} K {vec(params[1][i])} V {vec(params[2][i])}
            </div>
          ))}
        </details>
      </Layout>
    </div>
  )
}
