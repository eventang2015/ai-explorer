import { Fragment, useEffect, useState } from 'react'
import { Layout, Forecast, Slider, Stepper, vec, fmt } from '../stage1/ui'
import {
  compare,
  polar,
  winner,
  nodes,
  ids,
  defaultQuery,
  distance,
  order,
  scanFrames,
  graph,
  graphSearch,
  type Point,
} from './geometry'
import type { runComparison } from './database'

const x = (v: number) => 22 + v * 28,
  y = (v: number) => 220 - v * 28
const ink = 'var(--fx-ink)',
  main = 'var(--fx-main)',
  alt = 'var(--fx-alt)'

export function Angles({ polarMode = false }: { polarMode?: boolean }) {
  const [degrees, angle] = useState(30),
    [length, scale] = useState(polarMode ? 4 : 1)
  const q: Point = polarMode ? polar(degrees, length) : [1, 0]
  const a: Point = polarMode ? [5, 0] : [length, 0],
    b: Point = polarMode ? [0, 5] : [1, 1]
  const u = compare(q, a),
    v = compare(q, b)
  const labels = ['查询', 'A · 破损', 'B · 遗失']
  const r = polar(degrees, 1.2)
  return (
    <div className="fx-stack">
      {polarMode ? (
        <Forecast ask="固定角度，只把查询长度从 4 减到 2，余弦排名会变吗？" choices={['会', '不会']} />
      ) : (
        <Forecast ask="把 A 放大 3 倍，谁的直线距离更小？" choices={['A', 'B', '一样']} />
      )}
      <Layout
        controls={
          <>
            {polarMode && (
              <Slider
                label="查询角度"
                min={0}
                max={90}
                step={5}
                unit="°"
                value={degrees}
                change={angle}
              />
            )}
            <Slider
              label={polarMode ? '查询长度' : 'A 的倍数'}
              min={polarMode ? 0 : 1}
              max={6}
              value={length}
              change={scale}
            />
            <div className="fx-line">
              {(polarMode ? [0, 45, 90] : [1, 2, 3]).map((n) => (
                <button
                  key={n}
                  aria-pressed={(polarMode ? degrees : length) === n}
                  onClick={() => (polarMode ? angle(n) : scale(n))}
                >
                  {n}
                  {polarMode ? '°' : ' 倍'}
                </button>
              ))}
            </div>
            <svg
              className="fx-figure"
              viewBox="0 0 246 248"
              style={{ maxWidth: 320 }}
              role="img"
              aria-label="三条向量共用原点，圆圈表示查询，方块表示条款"
            >
              {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                <g key={n}>
                  <path
                    d={'M' + x(n) + ' ' + y(6) + ' v168 M22 ' + y(n) + ' h168'}
                    stroke="var(--fx-line)"
                  />
                  {n % 2 === 0 && (
                    <>
                      <text x={x(n)} y={239} textAnchor="middle">
                        {n}
                      </text>
                      <text x={10} y={y(n) + 4} textAnchor="middle">
                        {n}
                      </text>
                    </>
                  )}
                </g>
              ))}
              {[a, b].map(([i, j], n) => (
                <g key={n} style={{ color: n ? alt : main }}>
                  <path d={'M22 220 L' + x(i) + ' ' + y(j)} stroke="currentColor" strokeWidth="3" />
                  <rect x={x(i) - 4} y={y(j) - 4} width="8" height="8" fill="currentColor" />
                  <text x={x(i) + 9} y={y(j) - 8}>
                    {n ? 'B' : 'A'}
                  </text>
                </g>
              ))}
              <line
                x1="22"
                y1="220"
                x2={x(q[0])}
                y2={y(q[1])}
                stroke={ink}
                strokeWidth="2"
                strokeDasharray="4 3"
              />
              <circle cx={x(q[0])} cy={y(q[1])} r={7} fill="none" stroke={ink} strokeWidth={2} />
              {polarMode && length > 0 && (
                <path
                  d={'M55.6 220 A33.6 33.6 0 0 0 ' + x(r[0]) + ' ' + y(r[1])}
                  stroke={ink}
                  fill="none"
                />
              )}
            </svg>
            {[q, a, b].map((p, i) => (
              <div key={i} className="fx-line fx-between">
                <span style={{ color: [ink, main, alt][i] }}>{labels[i]}</span>
                <b>{vec(p)}</b>
              </div>
            ))}
          </>
        }
      >
        <b>同一对条款 · 三种比较</b>
        {(['cosine', 'distance', 'dot'] as const).map((method, i) => (
          <div className="fx-result fx-stack" key={i}>
            <div className="fx-line fx-between">
              <span>{['余弦相似度 ↑', '欧氏距离 ↓', '点积 ↑'][i]}</span>
              <span className="fx-badge">{winner(u[method], v[method], i === 1)}</span>
            </div>
            <div className="fx-line fx-between">
              <span className="fx-accent">A {u[method] === null ? '无方向' : fmt(u[method], 4)}</span>
              <span className="fx-alt">B {v[method] === null ? '无方向' : fmt(v[method], 4)}</span>
            </div>
          </div>
        ))}
        <span className="fx-note">
          {!length
            ? '零向量没有方向，先恢复正长度。'
            : '↑ 表示数值越大越靠前，↓ 表示越小越靠前。用未舍入的数值比较。'}
        </span>
      </Layout>
    </div>
  )
}

function Preview() {
  const [data, setData] = useState<Awaited<ReturnType<typeof runComparison>>>()
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [idx, pick] = useState(0)
  async function launch() {
    setBusy(true)
    setError('')
    setData(undefined)
    try {
      const { runComparison } = await import('./database')
      setData(await runComparison())
    } catch (e) {
      setError(e instanceof Error ? e.message : '数据库未能启动')
    } finally {
      setBusy(false)
    }
  }
  const current = data?.records[idx]
  return (
    <div className="fx-panel fx-stack">
      <b>用真实向量复查 · PGlite + pgvector</b>
      <span className="fx-note">
        点下方按钮才会下载数据库引擎与 512 维预计算向量，首次加载约 16
        MB（未压缩）。只在当前浏览器内存中建表，查询结束后关闭。
      </span>
      <div className="fx-line">
        <button className="fx-action" onClick={launch} disabled={busy}>
          {busy ? '正在加载并查询…' : data ? '重新运行数据库' : '启动浏览器数据库'}
        </button>
      </div>
      {error && (
        <div role="alert" className="fx-warn">
          未取得结果 · {error}。请检查网络和浏览器 WebAssembly 支持后重试。
        </div>
      )}
      {data && current && (
        <>
          <div role="status">
            {data.model} · {data.docCount} 条原文 · 前五名顺序一致{' '}
            {data.records.filter((r) => r.match).length}/{data.records.length}
          </div>
          <div className="fx-line">
            {data.records.map((_r, i) => (
              <button key={i} aria-pressed={i === idx} onClick={() => pick(i)}>
                问题 {i + 1}
              </button>
            ))}
          </div>
          <b>{current.question}</b>
          <div className="fx-cells" style={{ gridTemplateColumns: '2em minmax(0,1fr) minmax(0,1fr)' }}>
            <span>名次</span>
            <span>全扫描 · 距离</span>
            <span>数据库 · 距离</span>
            {current.detail.map((r, i) => (
              <Fragment key={r.id}>
                <span>{i + 1}</span>
                <span className="fx-value">
                  {r.id} · {fmt(r.exact, 6)}
                </span>
                <span className="fx-value" data-highlight={r.dbId === r.id}>
                  {r.dbId ?? '缺失'} · {r.dbDistance == null ? '—' : fmt(r.dbDistance, 6)}
                </span>
              </Fragment>
            ))}
          </div>
          <div className="fx-result">
            {current.match ? '前五名编号一致' : '编号存在差异'} · 本次 SQL 查询 {fmt(current.ms, 2)}{' '}
            ms，未计启动、建表和读执行计划。
          </div>
          <details>
            <summary>对照原文与数据库执行计划</summary>
            {current.detail.map((r) => (
              <div key={r.id} className="fx-result">
                {r.dbId} · {r.text}
              </div>
            ))}
            {current.plan.map((line, i) => (
              <div key={i} className="fx-note">
                {line.replace(/\[[^\]]{150,}\]/g, '[省略 512 维查询向量]')}
              </div>
            ))}
          </details>
        </>
      )}
    </div>
  )
}

export function Nearest({ network = false }: { network?: boolean }) {
  const [step, setStep] = useState(0),
    [width, setWidth] = useState(network ? 1 : 2),
    [height, setHeight] = useState(defaultQuery[1]),
    [play, setPlay] = useState(false)
  const q: Point = [defaultQuery[0], height]
  const all = order(q),
    scans = scanFrames(q, width),
    trace = graphSearch(q, width)
  const max = (network ? trace.length : scans.length) - 1
  const current = network ? trace[step] : null
  const scan = scans[Math.min(scans.length - 1, step)]
  const seen = current?.seen ?? scan.visited
  const selected = current?.kept ?? scan.best.map((h) => h.id)
  const focus = current ? current.inspected || current.entry : seen.at(-1)
  function go(n: number) {
    setPlay(false)
    setStep(n)
  }
  useEffect(() => {
    if (!play) return
    const timer = window.setTimeout(() => {
      setStep((s) => Math.min(s + 1, max))
      if (step + 1 >= max) setPlay(false)
    }, 900)
    return () => window.clearTimeout(timer)
  }, [step, play, max])
  return (
    <div className="fx-stack">
      <Forecast
        ask={network ? '底层只留 1 个候选，能到 F 吗？' : '默认前两名中，D 最后还在吗？'}
        choices={network ? ['能', '不能'] : ['还在', '被移出']}
      />
      <Layout
        controls={
          <>
            <Slider
              label={network ? '底层候选容量 ef' : '保留数量 K'}
              min={1}
              max={network ? 4 : 6}
              value={width}
              change={(v) => {
                setWidth(v)
                go(0)
              }}
            />
            <Slider
              label="查询纵坐标"
              min={0}
              max={6}
              value={height}
              change={(v) => {
                setHeight(v)
                go(0)
              }}
            />
            <div className="fx-line fx-between">
              <span>查询 {vec(q)}</span>
              <span>
                第 {step} / {max} 步
              </span>
            </div>
            <Stepper at={step} max={max} go={go} label="下一步" />
            <div className="fx-line">
              <button
                onClick={() => {
                  if (step === max) setStep(0)
                  setPlay(!play)
                }}
              >
                {play ? '暂停' : step === max ? '重播' : '播放'}
              </button>
            </div>
            <div className="fx-result" aria-live="polite">
              {current ? (
                <>
                  <b>
                    第 {current.layer} 层 · 入口 {current.entry}
                  </b>
                  <div>
                    {current.stop
                      ? '本层停止'
                      : current.inspected
                        ? '展开 ' + current.inspected
                        : '从入口开始'}
                  </div>
                  <div>已测距 · {seen.join('、')}</div>
                  <div>待展开 · {current.frontier.join('、') || '空'}</div>
                </>
              ) : (
                <>
                  {step ? '新访问 ' + focus : '从 A 开始扫描'}
                  {scan.removed ? '，移出 ' + scan.removed : ''}
                </>
              )}
            </div>
            <div className="fx-note">
              更改参数会从头开始。当前保留点用圆环标记，十字是查询。
              {network ? '仅显示本层边。' : '等距时按编号排序。'}
            </div>
          </>
        }
      >
        <svg
          className="fx-figure"
          viewBox="0 0 313 247"
          role="img"
          aria-label="六个条款点和查询位置，当前保留编号在图下方列出"
        >
          {[0, 1, 2, 3, 4, 5, 6].map((n) => (
            <path key={n} d={'M22 ' + y(n) + ' h264'} stroke="var(--fx-line)" />
          ))}
          {current &&
            Object.entries(graph[current.layer]).flatMap(([a, ns]) =>
              ns
                .filter((b) => b > a)
                .map((b) => (
                  <line
                    key={a + b}
                    x1={x(nodes[a][0])}
                    y1={y(nodes[a][1])}
                    x2={x(nodes[b][0])}
                    y2={y(nodes[b][1])}
                    stroke={focus === a || focus === b ? main : 'var(--fx-sub)'}
                    strokeWidth={2}
                  />
                )),
            )}
          {ids.map((id) => {
            const [u, v] = nodes[id]
            return (
              <g
                key={id}
                transform={'translate(' + x(u) + ',' + y(v) + ')'}
                opacity={current && !graph[current.layer][id] ? 0.35 : 1}
              >
                {!current && selected.includes(id) && (
                  <line x2={x(q[0]) - x(u)} y2={y(q[1]) - y(v)} stroke={alt} strokeDasharray="4 3" />
                )}
                <circle r={6} fill={seen.includes(id) ? main : 'var(--fx-line)'} />
                {selected.includes(id) && <circle r={10} fill="none" stroke={alt} strokeWidth={3} />}
                <text x={id === 'C' ? 12 : 0} y={-14} textAnchor="middle">
                  {id}
                </text>
              </g>
            )
          })}
          <path d={'M' + (x(q[0]) - 6) + ' ' + y(q[1]) + 'h12m-6 -6v12'} stroke={ink} strokeWidth={3} />
        </svg>
        <div className="fx-line">
          当前保留{' '}
          {selected.map((id) => (
            <span key={id} className="fx-badge">
              {id} · {fmt(distance(q, nodes[id]))}
            </span>
          ))}
          {!selected.length && '空'}
        </div>
        {step === max && (
          <div className="fx-result">
            {network
              ? selected[0] === all[0].id
                ? '命中精确第一名'
                : '漏掉精确第一名 ' + all[0].id
              : '精确前 ' + width + ' 名 · ' + selected.join('、')}
          </div>
        )}
        <details>
          <summary>核对全部坐标与精确距离</summary>
          {all.map((h) => (
            <div key={h.id} className="fx-line fx-between">
              <span>
                {h.id} {vec(nodes[h.id])}
              </span>
              <span>{fmt(h.d, 4)}</span>
            </div>
          ))}
        </details>
      </Layout>
      {!network && <Preview />}
    </div>
  )
}
