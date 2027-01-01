import { Fragment, useState } from 'react'
import { Contributions, Basin } from './figures'
import { classify, cues, descent, initialWeights, multiply, tickets } from './math'
import { Forecast, Layout, Slider, Stepper, TextBox, fmt, replace, vec } from './ui'

export function Neuron() {
  const [text, setText] = useState(tickets[0])
  const [ws, setWs] = useState(initialWeights)
  const { x, terms, sum, decision } = classify(text, ws)
  const baseline = classify(text, initialWeights)
  const names = [...cues, '偏置']
  return (
    <div className="fx-stack">
      <TextBox label="待分流的音箱工单" value={text} change={setText} />
      <div className="fx-line">
        {['想换货', '想退款', '未提诉求'].map((s, i) => (
          <button key={s} aria-pressed={text === tickets[i]} onClick={() => setText(tickets[i])}>
            {s}
          </button>
        ))}
      </div>
      <Forecast ask="默认工单只把第三个权重改为 1，会判给谁？" choices={['换货', '转人工', '退款']} />
      <Layout
        controls={
          <>
            <div className="fx-title">每项加多少分？</div>
            {ws.map((w, i) => (
              <Slider
                key={i}
                label={i === 3 ? '偏置 b' : '「' + names[i] + '」权重'}
                value={w}
                min={-4}
                max={4}
                step={0.5}
                change={(v) => setWs(replace(ws, i, v))}
              />
            ))}
          </>
        }
      >
        <Contributions names={names} terms={terms} sum={sum} />
        <div className="fx-cells">
          <span>线索</span>
          <span>输入 × 权重</span>
          <span>贡献</span>
          {names.map((name, i) => (
            <Fragment key={i}>
              <span>{name}</span>
              <span className="fx-value">
                {x[i]} × {ws[i]}
              </span>
              <span className="fx-value" data-highlight={!!terms[i]}>
                {terms[i]}
              </span>
            </Fragment>
          ))}
        </div>
        <div className="fx-result fx-stack" aria-live="polite">
          <div className="fx-line fx-between">
            <span>同句初始分 {baseline.sum}</span>
            <span>{baseline.decision}</span>
          </div>
          <div className="fx-line fx-between">
            <span className="fx-accent">当前总分 {sum}</span>
            <span className="fx-badge">{decision}</span>
          </div>
          <svg className="fx-figure" viewBox="0 0 320 49" aria-hidden="true">
            <path d="M10 18 H160" stroke="var(--fx-main)" strokeWidth="4" />
            <path d="M160 18 H310" stroke="var(--fx-alt)" strokeWidth="4" />
            <path d="M160 9 V27" stroke="currentColor" />
            <circle
              cx={160 + (sum * 150) / 16}
              cy="18"
              r="6"
              fill="var(--fx-ink)"
              stroke="var(--fx-paper)"
              strokeWidth="2"
            />
            <text x="10" y="42">
              −16 退款
            </text>
            <text x="160" y="42" textAnchor="middle">
              0
            </text>
            <text textAnchor="end" x="310" y="42">
              换货 +16
            </text>
          </svg>
          <span className="fx-note">
            {!text.trim()
              ? '消息为空，忽略偏置并转人工。'
              : x.slice(0, 3).some(Boolean)
                ? '零分时转人工。分数表示倾向，不是概率。'
                : '未命中线索，当前总分只来自偏置。'}
          </span>
        </div>
      </Layout>
    </div>
  )
}

export function Gradient() {
  const [start, setStart] = useState(0)
  const [rate, setRate] = useState(2)
  const [steps, setSteps] = useState(0)
  const series = [descent(0.5, steps, start), descent(rate, steps, start)]
  const max = Math.max(0.01, ...series.flat().map((p) => p.loss))
  const current = series[1][steps]
  return (
    <div className="fx-stack">
      <Forecast ask="从 0 开始，学习率为 2 时，三步后损失会怎样？" choices={['变小', '相同', '变大']} />
      <Layout
        controls={
          <>
            <div className="fx-title">目标分 2 · 共走三步</div>
            <Slider label="共同初值 w" min={-2} max={4} value={start} change={setStart} />
            <div className="fx-accent">A · 学习率 0.5</div>
            <Slider label="B · 学习率" min={0} max={2.5} step={0.1} value={rate} change={setRate} />
            <Stepper at={steps} max={3} go={setSteps} label="走一步" />
            <div className="fx-note">
              改参数会从共同初值重新推算到当前步。纵轴随已出现的最大损失缩放。
            </div>
          </>
        }
      >
        <Basin a={series[0][steps]} b={current} previous={series[1][Math.max(0, steps - 1)]} />
        <div className="fx-line fx-between">
          <b>损失随步数的变化</b>
          <span className="fx-accent">● A</span>
          <span className="fx-alt">□ B</span>
        </div>
        <svg
          className="fx-figure"
          viewBox="0 0 324 165"
          role="img"
          aria-label="两个学习率的损失曲线，横轴为更新步数，纵轴为损失。下方列出各点数值"
        >
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <path d={'M55 ' + (132 - f * 112) + 'h250'} stroke="var(--fx-line)" />
              <text x="48" y={136 - f * 112} textAnchor="end">
                {fmt(f * max)}
              </text>
            </g>
          ))}
          {[0, 1, 2, 3].map((j) => (
            <text key={j} x={57 + j * 82} y="155" textAnchor="middle">
              {j}
            </text>
          ))}
          {series.map((seq, i) => (
            <g key={i} stroke={i ? 'var(--fx-alt)' : 'var(--fx-main)'} strokeWidth="2.5" fill="none">
              <polyline
                points={seq.map((p) => 57 + 82 * p.step + ',' + (132 - (p.loss / max) * 112)).join(' ')}
                strokeDasharray={i ? '5 3' : undefined}
              />
              {seq.map((p) =>
                i ? (
                  <rect
                    key={p.step}
                    x={51 + p.step * 82}
                    y={126 - (p.loss / max) * 112}
                    width="12"
                    height="12"
                  />
                ) : (
                  <circle key={p.step} cx={57 + p.step * 82} cy={132 - (p.loss / max) * 112} r="3" />
                ),
              )}
            </g>
          ))}
        </svg>
        <div className="fx-cells" style={{ gridTemplateColumns: '2.5em 1fr 1fr' }}>
          <span>步</span>
          <span>A 权重 / 损失</span>
          <span>B 权重 / 损失</span>
          {series[0].map((p, i) => (
            <Fragment key={i}>
              <span>{i}</span>
              <span className="fx-accent">
                {fmt(p.w)} / {fmt(p.loss, 5)}
              </span>
              <span className="fx-alt">
                {fmt(series[1][i].w)} / {fmt(series[1][i].loss, 6)}
              </span>
            </Fragment>
          ))}
        </div>
        <div className="fx-result" aria-live="polite">
          B 第 {steps} 步 · 斜率 = {fmt(current.w)} − 2 = {fmt(current.slope)}
          {steps < 3 && (
            <div>
              下一步权重 = {fmt(current.w)} − {rate} × ({fmt(current.slope)})
            </div>
          )}
        </div>
      </Layout>
    </div>
  )
}

const inputs = [
  [1, 1, 1],
  [1, 1, 0],
]
const originalW = [
  [1, 0],
  [0, 2],
  [2, -1],
]
const intents = ['换货', '退款']

export function Matrix() {
  const [w, setW] = useState(originalW)
  const [[row, col], select] = useState([0, 0])
  const [feature, setFeature] = useState(2)
  const result = multiply(inputs, w)
  const baseline = multiply(inputs, originalW)
  return (
    <div className="fx-stack">
      <Forecast
        ask="把「不想退款 → 换货」权重从 2 降为 0，哪行会变？"
        choices={['仅 A', '仅 B', '两行']}
      />
      <Layout
        controls={
          <>
            <div className="fx-title">X · 两张工单 × 三列特征</div>
            <div className="fx-note">列序为换、退款、不想退款。A 想换货，B 想退款。</div>
            {inputs.map((x, i) => (
              <div key={i} className="fx-line fx-between">
                <b className={i === row ? 'fx-accent' : ''}>{'AB'[i]}</b>
                <span>{vec(x)}</span>
              </div>
            ))}
            <div className="fx-title">W · 点一个权重修改</div>
            <div className="fx-cells">
              <span>特征</span>
              {intents.map((s) => (
                <span key={s}>{s}</span>
              ))}
              {w.map((v, i) => (
                <Fragment key={i}>
                  <span>{cues[i]}</span>
                  {v.map((n, j) => (
                    <button
                      key={j}
                      aria-pressed={i === feature && j === col}
                      aria-label={cues[i] + '对' + intents[j] + '的权重 ' + n}
                      onClick={() => {
                        setFeature(i)
                        select([row, j])
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </Fragment>
              ))}
            </div>
            <Slider
              label={cues[feature] + ' → ' + intents[col]}
              min={-3}
              max={3}
              value={w[feature][col]}
              change={(v) => setW(replace(w, feature, replace(w[feature], col, v)))}
            />
          </>
        }
      >
        <div className="fx-title">XW · 点结果追踪行与列</div>
        <span className="fx-note">形状 (2 × 3) × (3 × 2) → (2 × 2)</span>
        <div className="fx-cells">
          <span>工单</span>
          {intents.map((s) => (
            <span key={s}>{s}</span>
          ))}
          {result.map((v, i) => (
            <Fragment key={i}>
              <b>{'AB'[i]}</b>
              {v.map((n, j) => (
                <button
                  key={j}
                  aria-label={'AB'[i] + intents[j] + '得分 ' + n}
                  aria-pressed={i === row && j === col}
                  onClick={() => select([i, j])}
                >
                  {n}
                </button>
              ))}
            </Fragment>
          ))}
        </div>
        <div className="fx-result fx-stack" aria-live="polite">
          <b>
            {'AB'[row]} 的{intents[col]}分
          </b>
          <span>
            {vec(inputs[row])} · {vec(w.map((v) => v[col]))}
          </span>
          <span>
            {inputs[row].map((n, i) => n + ' × (' + w[i][col] + ')').join(' + ')} ={' '}
            <b className="fx-accent">{result[row][col]}</b>
          </span>
          <span className="fx-note">
            初始得分 {baseline[row][col]}，本次变化 {result[row][col] - baseline[row][col]}。
          </span>
        </div>
      </Layout>
    </div>
  )
}
