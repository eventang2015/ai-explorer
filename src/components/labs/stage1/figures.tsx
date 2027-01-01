import { useState, useEffect, useRef } from 'react'
import { fmt, pct, vec } from './ui'

// Widths encode the magnitude of the individual terms, not a probability.
export function Contributions({ names, terms, sum }: { names: string[]; terms: number[]; sum: number }) {
  return (
    <div className="fx-panel">
      <b>四条线汇成一个分数</b>
      <svg
        viewBox="0 0 326 152"
        className="fx-figure"
        role="img"
        aria-label={names.map((n, i) => n + '贡献' + terms[i]).join('，') + '。总分' + sum}
      >
        {terms.map((n, i) => {
          const y = 20 + 37 * i
          const tone = n > 0 ? 'var(--fx-alt)' : n < 0 ? 'var(--fx-main)' : 'var(--fx-sub)'
          return (
            <g key={i} data-amount={n}>
              <text x="6" y={y + 5}>
                {names[i]}
              </text>
              <text
                x="96"
                y={y + 5}
                textAnchor="end"
                style={{ color: tone, fontSize: 14, fontWeight: 700 }}
              >
                {n > 0 ? '+' : ''}
                {n}
              </text>
              <path
                d={'M110 ' + y + ' C160 ' + y + ' 186 76 226 76'}
                className="fx-wire"
                stroke={tone}
                strokeWidth={n ? 1 + Math.abs(n) * 2 : 1}
                strokeDasharray={n ? undefined : '3 4'}
                fill="none"
              />
              <circle cx="110" cy={y} r="4" fill={tone} />
            </g>
          )
        })}
        <circle cx="261" cy="76" r="35" fill="var(--fx-paper)" stroke="var(--fx-sub)" />
        <text x="261" y="71" textAnchor="middle">
          总分
        </text>
        <text
          x="261"
          y="94"
          textAnchor="middle"
          style={{ fontSize: 19, fontWeight: 700, color: 'var(--fx-ink)' }}
        >
          {sum}
        </text>
      </svg>
      <span className="fx-note">线越粗，加减的分数越多。虚线贡献 0。只改第三项，再试同义句。</span>
    </div>
  )
}

type Point = { w: number; loss: number }
export function Basin({ a, b, previous }: { a: Point; b: Point; previous: Point }) {
  // On the exact curve x = 2 + u, L = u²/2. Use a fixed minimum scale for ordinary steps.
  const radius = Math.max(3, Math.abs(a.w - 2), Math.abs(b.w - 2), Math.abs(previous.w - 2))
  const x = (w: number) => 163 + (132 * (w - 2)) / radius
  const y = (loss: number) => 127 - (200 * loss) / (radius * radius)
  const plot = useRef<SVGSVGElement>(null)
  const previousWeights = useRef([a.w, b.w])
  useEffect(() => {
    const start = previousWeights.current
    previousWeights.current = [a.w, b.w]
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Interpolate the weight for display only; L(w) determines the vertical coordinate.
    const animations = Array.from(plot.current!.querySelectorAll('[data-ball]')).map((ball, i) => {
      const destination = previousWeights.current[i]
      const from = Math.max(2 - radius, Math.min(2 + radius, start[i]))
      const frames = Array.from({ length: 33 }, (_, j) => {
        const w = from + ((destination - from) * j) / 32
        const dx = (132 * (w - destination)) / radius
        const dy = (-100 * ((w - 2) ** 2 - (destination - 2) ** 2)) / (radius * radius)
        return { transform: 'translate(' + dx + 'px,' + dy + 'px)' }
      })
      return ball.animate(frames, { duration: 460, easing: 'ease-in-out' })
    })
    return () => animations.forEach((animation) => animation.cancel())
  }, [a.w, b.w, radius])
  return (
    <div className="fx-panel">
      <b>同一只碗，两个落点</b>
      <svg
        ref={plot}
        className="fx-figure"
        viewBox="0 0 326 168"
        role="img"
        aria-label={
          '权重横轴，损失纵轴。A 的权重 ' + fmt(a.w) + '，B 的权重 ' + fmt(b.w) + '。最低点在 2。'
        }
      >
        <path d="M11 127 H315 M163 14 V127" fill="none" stroke="var(--fx-line)" strokeDasharray="3 4" />
        <path d="M31 27 Q163 227 295 27" fill="none" stroke="var(--fx-sub)" strokeWidth="2" />
        <path
          d={'M' + x(previous.w) + ' ' + y(previous.loss) + ' V127'}
          stroke="var(--fx-alt)"
          strokeDasharray="3 4"
          opacity=".7"
        />
        <circle
          cx={x(previous.w)}
          cy={y(previous.loss)}
          r="8"
          stroke="var(--fx-alt)"
          strokeDasharray="2 3"
          fill="none"
        />
        {[a, b].map(({ w, loss }, i) => (
          <g key={i}>
            <path
              d={'M' + x(w) + ' ' + y(loss) + ' V127'}
              stroke={i ? 'var(--fx-alt)' : 'var(--fx-main)'}
              strokeWidth="1.5"
            />
            <circle
              data-ball={i ? 'B' : 'A'}
              className="fx-ball"
              cx={x(w)}
              cy={y(loss)}
              r={i ? 5 : 9}
              fill={i ? 'var(--fx-alt)' : 'var(--fx-main)'}
              stroke="var(--fx-paper)"
              strokeWidth="1.5"
            />
          </g>
        ))}
        <text x="163" y="151" textAnchor="middle">
          目标 2
        </text>
        <text x="10" y="15">
          损失 ↑
        </text>
        <text x="31" y="151" textAnchor="middle">
          {fmt(2 - radius)}
        </text>
        <text x="295" y="151" textAnchor="middle">
          {fmt(2 + radius)}
        </text>
        <text x="309" y="90" textAnchor="end">
          权重 →
        </text>
      </svg>
      <div className="fx-line fx-between">
        <span className="fx-accent">大球 A · {fmt(a.w)}</span>
        <span className="fx-alt">小球 B · {fmt(b.w)}</span>
      </div>
      <span className="fx-note">
        横轴是权重，高度是损失。虚圈是 B
        的上一步。动画只连起落点，中间位置不算更新。下面另按步数画损失。两幅图的刻度会随参数调整。
      </span>
    </div>
  )
}

export function Mixing({ weights, values }: { weights: number[]; values: number[][] }) {
  return (
    <div className="fx-panel">
      <b>权重决定取多少，值决定取到什么</b>
      <svg
        className="fx-figure"
        viewBox="0 0 340 130"
        role="img"
        aria-label={weights
          .map(
            (w, i) => ['摔坏', '换货'][i] + '占' + pct(w) + '，贡献' + vec(values[i].map((v) => v * w)),
          )
          .join('。')}
      >
        {weights.map((w, i) => {
          const y = 30 + 72 * i
          const tone = i ? 'var(--fx-alt)' : 'var(--fx-main)'
          return (
            <g key={i} data-share={w}>
              <text x="3" y={y - 4} style={{ color: tone }}>
                {['摔坏', '换货'][i]} {pct(w)}
              </text>
              <text x="3" y={y + 14}>
                值 {vec(values[i])}
              </text>
              <path
                d={'M94 ' + y + ' C127 ' + y + ' 140 65 179 65'}
                stroke={tone}
                strokeWidth={2 + w * 15}
                fill="none"
                className="fx-wire"
              />
              <text x="220" y={y - 5} style={{ color: tone }}>
                本项贡献
              </text>
              <text x="220" y={y + 13}>
                {vec(values[i].map((v) => v * w))}
              </text>
            </g>
          )
        })}
        <circle cx="183" cy="65" r="21" fill="var(--fx-paper)" stroke="var(--fx-sub)" />
        <text x="183" y="70" textAnchor="middle">
          相加
        </text>
      </svg>
      <small className="fx-note">
        只改值，看两条线的粗细会不会跟着变。贡献等于该项的值乘以它的权重。
      </small>
    </div>
  )
}

type AttentionRow = { weights: number[]; output: number[] }
export function Transformer({ positions, rows }: { positions: string[]; rows: AttentionRow[] }) {
  const [location, pick] = useState(2)
  const [stage, focus] = useState(0)
  const attention = rows[location].output
  // Didactic inputs independent of manually supplied Q,K,V; this is a block fragment.
  const x = [
    [1, 0],
    [0, 1],
    [1, 1],
  ][location]
  const residual = x.map((v, i) => v + attention[i])
  const diff = residual[0] - residual[1]
  const correction = [Math.max(0, diff) / 2, Math.max(0, -diff) / 2]
  const updated = residual.map((v, i) => v + correction[i])
  const path = [
    [
      '① 读可见位置',
      vec(attention),
      '取上方热力图「' + positions[location] + '」这一行的混合输出。改变遮罩或向量，再看这一步。',
    ],
    [
      '② 加回原值',
      vec(residual),
      '先把原来的表示 ' +
        vec(x) +
        ' 与读回的 ' +
        vec(attention) +
        ' 逐项相加。这条保留原信息的旁路叫残差连接。',
    ],
    [
      '③ 逐位置加工',
      vec(correction),
      '给两个数分别算“自己减对方”，负数归零，再乘 0.5。第一项是 max(0, ' +
        fmt(residual[0]) +
        ' − ' +
        fmt(residual[1]) +
        ') × 0.5。这里用一组手设的前馈网络权重。',
    ],
    [
      '④ 再加回去',
      vec(updated),
      '把步骤②的 ' +
        vec(residual) +
        ' 加上步骤③的 ' +
        vec(correction) +
        '。这个位置得到新的表示，还没有选出下一个词。',
    ],
  ]
  return (
    <section className="fx-stack fx-panel" aria-label="Transformer 局部推演">
      <b>跟一格走过 Transformer 的一部分</b>
      <span className="fx-note">
        选择一个位置，再点下方四步。试着只改 V，观察权重不动时，后面的表示会不会变。
      </span>
      <div className="fx-line">
        {positions.map((name, i) => (
          <button key={i} aria-pressed={location === i} onClick={() => pick(i)}>
            跟踪 {name}
          </button>
        ))}
      </div>
      <div className="fx-mixbar" aria-hidden="true">
        {rows[location].weights.map((w, i) => (
          <span key={i} style={{ width: w * 100 + '%' }} />
        ))}
      </div>
      <span className="fx-note">
        {rows[location].weights.map((w, i) => positions[i] + ' ' + pct(w)).join(' · ')}
      </span>
      <div className="fx-pass">
        {path.map(([name, values], i) => (
          <button key={i} aria-current={stage === i ? 'step' : undefined} onClick={() => focus(i)}>
            <span>{name}</span>
            <b>{values}</b>
          </button>
        ))}
      </div>
      <div className="fx-result" aria-live="polite">
        {path[stage][2]}
      </div>
      <small className="fx-note">
        这是单头教学片段。原始表示和 Q、K、V
        独立手设，省略多头合并、投影与归一化。实际网络通常从输入表示计算 Q、K、V，并逐层重复这些操作。
      </small>
    </section>
  )
}
