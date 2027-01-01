import { useState } from 'react'
import { bpe, clauses, distances, softmax, sum } from './math'
import { Bar, Forecast, Layout, Slider, Stepper, TextBox, fmt, pct, replace, vec } from './ui'

function Pieces({ words, joined }: { words: string[][]; joined?: string }) {
  return (
    <div className="fx-line">
      {words.map((w, i) => (
        <div key={i} className="fx-strip">
          {w.map((token, j) => (
            <span
              key={j + ':' + token}
              className={'fx-chip' + (joined === token ? ' fx-current-pair' : '')}
              data-long={Array.from(token).length > 1}
            >
              {token}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

export function BPE() {
  const [train, setTrain] = useState('换货 换货 退款')
  const [test, setTest] = useState('换货退款')
  const [round, setRound] = useState(0)
  const history = bpe(train, test)
  const { words, encoded, pairs } = history[round]
  const previous = history[round - 1]
  const pair = previous?.pairs[0]
  const joined = pair ? pair.a + pair.b : undefined
  return (
    <div className="fx-stack">
      <Forecast ask="第一轮后，「换货退款」会剩几块？" choices={['2 块', '3 块', '4 块']} />
      <Layout
        controls={
          <>
            <TextBox
              label="学习材料 · 空格分隔"
              value={train}
              change={(s) => {
                setTrain(s)
                setRound(0)
              }}
            />
            <TextBox label="试切文本 · 不参与计数" value={test} change={setTest} />
            <div className="fx-note">
              每栏最多 96 个 UTF-16 单元。空白作边界，最多学 8 轮。改学习材料会回到第 0 轮。
            </div>
            <div className="fx-line">
              {['退款 换货', '哈哈哈'].map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setTrain(s)
                    setRound(0)
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
            <Stepper at={round} max={history.length - 1} go={setRound} label="合并一轮" />
          </>
        }
      >
        <div className="fx-line fx-between">
          <b>第 {round} 轮 · 学习材料</b>
          <span>
            {history[0].words.flat().length} → {words.flat().length} 块
          </span>
        </div>
        {words.length ? (
          <Pieces words={words} joined={joined} />
        ) : (
          <span>请填写学习材料。试切文本仍按单个码点展示。</span>
        )}
        {pair && (
          <div className="fx-panel fx-stack" aria-live="polite">
            <div className="fx-line">
              <span className="fx-chip">{pair.a}</span> + <span className="fx-chip">{pair.b}</span>→{' '}
              <span key={round} className="fx-chip fx-current-pair">
                {joined}
              </span>
            </div>
            <b>
              数到 {pair.count} 处 · 实际合并 {previous.words.flat().length - words.flat().length} 处
            </b>
            <span className="fx-note">
              {pair.count > previous.words.flat().length - words.flat().length
                ? '相邻两对共用了中间一块，不能合并两次。'
                : '下划线标出这轮规则产生的符号。'}
              试切文本这轮减少 {previous.encoded.flat().length - encoded.flat().length} 块。
            </span>
          </div>
        )}
        <div className="fx-result fx-stack" aria-live="polite">
          <b>相邻符号对 · 频次</b>
          <div className="fx-line">
            {pairs.slice(0, 6).map(({ a, b, count }, i) => (
              <span className={i === 0 ? 'fx-badge' : 'fx-note'} key={i}>
                {a} + {b} × {count}
              </span>
            ))}
          </div>
          <div className="fx-note">
            {!pairs.length
              ? '词内已无可合并的一对。'
              : round === 8
                ? '已到 8 轮上限。'
                : '下一轮合并首项。并列时按首次出现顺序。'}
            {pairs.length > 6 ? '仅列前 6 对。' : ''}
          </div>
          <div>
            已学顺序 ·{' '}
            {history
              .slice(0, round)
              .map((h) => h.pairs[0].a + '+' + h.pairs[0].b)
              .join(' → ') || '尚无合并'}
          </div>
        </div>
        <div className="fx-line fx-between">
          <b>试切文本</b>
          <span>
            {history[0].encoded.flat().length} → {encoded.flat().length} 块
          </span>
        </div>
        {encoded.length ? (
          <Pieces words={encoded} joined={joined} />
        ) : (
          <span>输入新文字即可应用已有规则。</span>
        )}
      </Layout>
    </div>
  )
}

const labels = ['破损', '遗失']
export function Semantic() {
  const [x, setX] = useState(3),
    [y, setY] = useState(5)
  const ds = distances(x, y)
  const [threshold, gate] = useState(false)
  const outside = threshold && Math.min(...ds) > 2
  const tie = ds[0] === ds[1]
  const px = (n: number) => 28 + 30 * n
  const py = (n: number) => 262 - 30 * n
  const colors = ['var(--fx-main)', 'var(--fx-alt)']
  return (
    <div className="fx-stack">
      <Forecast ask="固定 y = 5，把 x 从 3 移到 5，最近的是谁？" choices={['破损', '遗失', '等距']} />
      <Layout
        controls={
          <>
            <span className="fx-title">「摔坏」的位置 · {vec([x, y])}</span>
            <Slider label="横坐标 x" min={0} max={8} step={0.5} value={x} change={setX} />
            <Slider label="纵坐标 y" min={0} max={8} step={0.5} value={y} change={setY} />
            <div className="fx-line">
              {[
                [3, 5],
                [4, 4],
                [5, 3],
              ].map(([a, b]) => (
                <button
                  key={a}
                  aria-pressed={x === a && y === b}
                  onClick={() => {
                    setX(a)
                    setY(b)
                  }}
                >
                  {vec([a, b])}
                </button>
              ))}
            </div>
            <label>
              <input type="checkbox" checked={threshold} onChange={(e) => gate(e.target.checked)} />{' '}
              距离至多 2 才采用
            </label>
            <span className="fx-note">
              点图或移动滑杆，观察哪条连线更短。虚线表示等距。试试 [4, 5]，最近的条款一定能通过门槛吗？
            </span>
          </>
        }
      >
        <svg
          className="fx-figure fx-map"
          onClick={(e) => {
            const matrix = e.currentTarget.getScreenCTM()
            if (!matrix) return
            const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
            const snap = (v: number) => Math.min(8, Math.max(0, Math.round(v / 15) / 2))
            setX(snap(p.x - 28))
            setY(snap(262 - p.y))
          }}
          style={{ maxWidth: 330 }}
          role="img"
          aria-label={'摔坏坐标' + vec([x, y]) + '，与两条条款之间的连线表示距离'}
          viewBox="0 0 300 289"
        >
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <g key={n}>
              <path d={'M28 ' + py(n) + 'h240 M' + px(n) + ' 22v240'} stroke="var(--fx-line)" />
              {!(n % 2) && (
                <>
                  <text textAnchor="end" x="18" y={py(n) + 4}>
                    {n}
                  </text>
                  <text x={px(n)} textAnchor="middle" y="280">
                    {n}
                  </text>
                </>
              )}
            </g>
          ))}
          {threshold &&
            clauses.map(([a, b], i) => (
              <circle
                key={i}
                data-zone={labels[i]}
                cx={px(a)}
                cy={py(b)}
                r="60"
                stroke={colors[i]}
                strokeWidth="1.3"
                fill={colors[i]}
                fillOpacity=".08"
              />
            ))}
          <path d="M28 262L268 22" stroke="currentColor" strokeDasharray="5 5" />
          {clauses.map(([a, b], i) => (
            <g key={i} style={{ color: colors[i] }}>
              <line
                x1={px(a)}
                y1={py(b)}
                x2={px(x)}
                y2={py(y)}
                stroke="currentColor"
                strokeWidth={tie ? 2 : ds[i] === Math.min(...ds) ? 4 : 1.5}
              />
              <rect x={px(a) - 5} y={py(b) - 5} width="10" height="10" rx="2" fill="currentColor" />
              <text x={px(a)} y={py(b) - 12} textAnchor="middle">
                {labels[i]}
              </text>
            </g>
          ))}
          <circle cx={px(x)} cy={py(y)} r="8" fill="none" stroke="var(--fx-ink)" strokeWidth="3" />
          <text x="284" y="266">
            x
          </text>
          <text x="24" y="12">
            y
          </text>
        </svg>
        <div className="fx-result fx-stack" aria-live="polite">
          {ds.map((d, i) => (
            <div key={i} className="fx-line fx-between">
              <span style={{ color: colors[i] }}>
                {labels[i]} {vec(clauses[i])}
              </span>
              <span>距离 {fmt(d)}</span>
            </div>
          ))}
          <b>○ 摔坏 · {tie ? '等距，请人工复核' : '最近的是' + labels[ds[0] < ds[1] ? 0 : 1]}</b>
          {threshold && (
            <span className={outside ? 'fx-warn' : 'fx-alt'}>
              {outside ? '落在两个圈外，暂无可采用条款。' : '落在门槛内，还要核实适用范围。'}
            </span>
          )}
        </div>
      </Layout>
    </div>
  )
}

const topics = ['换货', '退款', '咨询']
export function Softmax() {
  const [scores, setScores] = useState([2, 1, 0]),
    [offset, setOffset] = useState(0)
  const shifted = scores.map((s) => s + offset)
  const before = softmax(scores),
    after = softmax(shifted)
  return (
    <div className="fx-stack">
      <Forecast ask="全部加 1000，第一项概率会怎样？" choices={['上升', '不变', '下降']} />
      <Layout
        controls={
          <>
            <b>原始分数</b>
            {scores.map((v, i) => (
              <Slider
                key={i}
                label={topics[i]}
                value={v}
                min={-5}
                max={5}
                change={(s) => setScores(replace(scores, i, s))}
              />
            ))}
            <Slider
              label="共同加数"
              value={offset}
              min={-1000}
              max={1000}
              step={10}
              change={setOffset}
            />
            <div className="fx-line">
              {[-1000, 0, 1000].map((d) => (
                <button key={d} aria-pressed={d === offset} onClick={() => setOffset(d)}>
                  {d > 0 ? '+' : ''}
                  {d}
                </button>
              ))}
            </div>
          </>
        }
      >
        <div className="fx-line fx-between">
          <b>平移前 → 平移后</b>
          <span className="fx-note">概率</span>
        </div>
        {topics.map((name, i) => (
          <div key={i}>
            <div className="fx-line fx-between">
              <span>
                {name} · {scores[i]} → {shifted[i]}
              </span>
              <span>
                <span className="fx-accent">{pct(before[i])}</span> →{' '}
                <span className="fx-alt">{pct(after[i])}</span>
              </span>
            </div>
            <Bar value={after[i]} alt />
          </div>
        ))}
        <div className="fx-result fx-stack" aria-live="polite">
          <b>
            总和 {fmt(sum(before))} → {fmt(sum(after))}
          </b>
          <span>
            减去最大分 {Math.max(...shifted)}，得 {vec(shifted.map((v) => v - Math.max(...shifted)))}
          </span>
          <span>
            取指数后为{' '}
            {vec(
              shifted.map((v) => Math.exp(v - Math.max(...shifted))),
              5,
            )}
          </span>
          <span className="fx-note">按未舍入值计算，显示百分比之和可能稍有偏差。</span>
        </div>
      </Layout>
    </div>
  )
}
