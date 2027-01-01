import { Fragment, useState } from 'react'
import { choose, corpus, end, greedy, kv, predict, sample } from './math'
import { Bar, Forecast, Layout, Slider, fmt, pct } from './ui'

export function Generate() {
  const [prefix, setPrefix] = useState<string[]>([])
  const [limit, setLimit] = useState(4)
  const next = predict(prefix)
  const over = prefix.includes(end),
    full = prefix.length >= limit
  const matches = corpus.filter((row) => prefix.every((v, i) => row[i] === v)).length
  return (
    <div className="fx-stack">
      <Forecast ask="第一步改选「已」，下一步还能选「提供」吗？" choices={['可以', '不可以']} />
      <Layout
        controls={
          <>
            <b>五条候选答复 · 逐条统计</b>
            {corpus.map((row, i) => (
              <div key={i} className="fx-line">
                <span
                  className={
                    row.every((v, j) => j >= prefix.length || prefix[j] === v) ? 'fx-alt' : 'fx-note'
                  }
                >
                  {row.every((v, j) => j >= prefix.length || prefix[j] === v) ? '✓' : '×'}{' '}
                  {row.join(' ')}
                </span>
              </div>
            ))}
            <Slider
              label="最多选几块（含结束）"
              min={1}
              max={4}
              value={limit}
              change={(n) => {
                setLimit(n)
                setPrefix(prefix.slice(0, n))
              }}
            />
            <span className="fx-note">调低上限将截断已有前缀。并列时自动模式按材料顺序选第一项。</span>
          </>
        }
      >
        <div className="fx-line fx-between">
          <b>
            已选 {prefix.length} / {limit}
          </b>
          <span>匹配 {matches} 条</span>
        </div>
        <div className="fx-result" aria-live="polite">
          <div className="fx-note">用户 · 音箱摔坏了，想换一个。</div>
          <div className="fx-line">
            回复{' '}
            {prefix.length
              ? prefix.map((w, i) => (
                  <span className="fx-chip" key={i}>
                    {w}
                  </span>
                ))
              : '等待选择第一块'}
          </div>
        </div>
        {over || full ? (
          <b className={over ? 'fx-alt' : 'fx-warn'}>
            {over ? '遇到结束标记，生成完成。' : '已到长度上限，可能尚未说完。'}
          </b>
        ) : (
          <>
            <b>点选下一块</b>
            {next.map(({ token, count, p }) => (
              <div key={token} className="fx-stack">
                <div className="fx-line fx-between">
                  <button onClick={() => setPrefix([...prefix, token])}>{token}</button>
                  <span>
                    {count} / {matches} · {pct(p)}
                  </span>
                </div>
                <Bar value={p} />
              </div>
            ))}
          </>
        )}
        <div className="fx-line">
          <button disabled={!prefix.length} onClick={() => setPrefix([])}>
            重选第一步
          </button>
          <button disabled={!prefix.length} onClick={() => setPrefix(prefix.slice(0, -1))}>
            退一步
          </button>
          <button
            className="fx-action"
            disabled={over || full}
            onClick={() => setPrefix(greedy(prefix, limit))}
          >
            按最高概率补全
          </button>
        </div>
      </Layout>
      <span className="fx-note">
        浏览器按前缀计数，用户消息固定。材料中的「已完成换货」没有业务凭证。
      </span>
    </div>
  )
}

const tokens = ['请', '已', '可以', '稍等']
const logits = [3, 2, 1, 0]
export function Sampling() {
  const [t, setT] = useState(1),
    [k, setK] = useState(4),
    [p, setP] = useState(1),
    [draw, setDraw] = useState(0.7)
  const { original, afterK, final } = sample(logits, t, k, p)
  const picked = choose(final, draw)
  const before = final.slice(0, picked).reduce((a, b) => a + b, 0)
  return (
    <div className="fx-stack">
      <Forecast ask="默认分数只改 P 为 0.8，会留下几个候选？" choices={['1 个', '2 个', '3 个']} />
      <Layout
        controls={
          <>
            <Slider label="温度 T" min={0.25} max={2} step={0.05} value={t} change={setT} />
            <Slider label="Top-K" min={1} max={4} value={k} change={setK} />
            <Slider label="Top-P" min={0.05} max={1} step={0.05} value={p} change={setP} />
            <Slider label="抽签数 u" min={0} max={0.999} step={0.001} value={draw} change={setDraw} />
            <div className="fx-line">
              <button onClick={() => setDraw(Math.floor(Math.random() * 1000) / 1000)}>
                随机抽一次
              </button>
              <button
                onClick={() => {
                  setT(1)
                  setK(4)
                  setP(1)
                }}
              >
                还原 T、K、P
              </button>
            </div>
            <div className="fx-note">保留抽签数做对照。随机按钮从 0 到 0.999 的一千个刻度中抽取。</div>
          </>
        }
      >
        <b>浏览器现场计算 · 每列重新归一化</b>
        <div className="fx-cells" style={{ gridTemplateColumns: 'repeat(4,minmax(0,1fr))' }}>
          <span>词 / 分</span>
          <span>调温后</span>
          <span>筛 K 后</span>
          <span>筛 P 后</span>
          {tokens.map((s, i) => (
            <Fragment key={i}>
              <span>
                {s} / {logits[i]}
              </span>
              {[original, afterK, final].map((v, j) => (
                <span key={j} className="fx-value" data-highlight={j === 2 && v[i] > 0}>
                  {v[i] ? pct(v[i]) : '移除'}
                </span>
              ))}
            </Fragment>
          ))}
        </div>
        <div className="fx-result fx-stack" aria-live="polite">
          <b>可选 · {tokens.filter((_, i) => final[i] > 0).join('、')}</b>
          <div style={{ display: 'flex', height: 16, position: 'relative' }} aria-hidden="true">
            {final.map((v, i) => (
              <div
                key={i}
                style={{
                  width: v * 100 + '%',
                  background: ['var(--fx-main)', 'var(--fx-alt)', 'var(--fx-hot)', 'var(--fx-sub)'][i],
                }}
              />
            ))}
            <div
              style={{
                position: 'absolute',
                left: draw * 100 + '%',
                top: -4,
                height: 24,
                borderLeft: '2px solid var(--fx-ink)',
                outline: '1px solid var(--fx-paper)',
              }}
            />
          </div>
          <div>
            按表格顺序分区。{draw} 落入约 [{fmt(before, 5)}, {fmt(before + final[picked], 5)})，选中{' '}
            <b className="fx-alt">{tokens[picked]}</b>。
          </div>
        </div>
        <div className="fx-note">
          初始分布约为 64.39%、23.69%、8.71%、3.21%。比较与抽签使用未舍入值。
        </div>
      </Layout>
    </div>
  )
}

export function Cache() {
  const [n, setN] = useState(1024),
    [layers, setLayers] = useState(24),
    [heads, setHeads] = useState(2)
  const [width, setWidth] = useState(64),
    [bytes, setBytes] = useState(2),
    [batch, setBatch] = useState(1)
  const data = kv(n, layers, heads, width, bytes, batch)
  const initial = kv(1024, layers, heads, width, bytes, batch)
  const max = Math.max(data.total, initial.total)
  const left = 2048 - n
  return (
    <div className="fx-stack">
      <Forecast ask="默认条件下历史长度翻倍，占用增加多少？" choices={['6 MiB', '12 MiB', '24 MiB']} />
      <Layout
        controls={
          <>
            <Slider
              label="每条历史长度"
              min={0}
              max={4096}
              step={128}
              value={n}
              change={setN}
              unit=" Token"
            />
            <div className="fx-line">
              <button disabled={n === 0 || n > 2048} onClick={() => setN(n * 2)}>
                长度翻倍
              </button>
              <button onClick={() => setN(1024)}>回到 1024</button>
            </div>
            <Slider label="层数" min={1} max={48} value={layers} change={setLayers} />
            <Slider label="每层 KV 头数" min={1} max={16} value={heads} change={setHeads} />
            <Slider label="每头维度" min={32} max={128} step={32} value={width} change={setWidth} />
            <Slider label="独立序列数" min={1} max={8} value={batch} change={setBatch} />
            <div className="fx-line">
              每个数值
              {[1, 2, 4].map((b) => (
                <button key={b} aria-pressed={b === bytes} onClick={() => setBytes(b)}>
                  {b} 字节
                </button>
              ))}
            </div>
          </>
        }
      >
        <div className="fx-result fx-stack" aria-live="polite">
          <div>每条序列新增一个 Token</div>
          <div>
            2 × {layers} × {heads} × {width} × {bytes} = {data.perToken} 字节
          </div>
          <div>
            共 {data.perToken} × {n} × {batch} = {data.total} 字节
          </div>
          <b className="fx-accent">理论用量 {fmt(data.mib, 5)} MiB</b>
        </div>
        <div>
          固定其余参数 · 1024 Token 为 {fmt(initial.mib, 5)} MiB
          <Bar value={initial.total / max} />
        </div>
        <div>
          当前 {n} Token 为 {fmt(data.mib, 5)} MiB
          <Bar value={data.total / max} alt />
        </div>
        <div className="fx-panel">
          假设每条窗口为 2048 Token
          <div className={left <= 0 ? 'fx-warn' : 'fx-alt'}>
            {left < 0
              ? '已超出 ' + -left + ' Token，当前用量仅作外推。'
              : '还可放 ' + left + ' Token（包括待生成内容）。'}
          </div>
        </div>
        <div className="fx-note">仅估算完整保留的键和值。未计模型权重、预分配、工作区或额外元数据。</div>
      </Layout>
    </div>
  )
}
