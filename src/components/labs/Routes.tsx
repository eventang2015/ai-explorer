import './routes.css'

type RelationProps = {
  rows: string[][]
  edges: string[]
  start: number
  hops: number
  correct: () => void
}
export function Relations({ rows, edges, start, hops, correct }: RelationProps) {
  const batches = ['红批', '蓝批']
  const error = edges[2] !== rows[2][1]
  const current = edges[start]
  return (
    <div className="ae-map">
      <svg
        viewBox="0 0 332 186"
        role="img"
        aria-label={
          '关系表。' +
          rows.map(([id], i) => id + ' 连接 ' + edges[i]).join('，') +
          '。当前沿 ' +
          rows[start][0] +
          ' 走 ' +
          hops +
          ' 跳。'
        }
      >
        {rows.map(([id, b], i) => {
          const y = 30 + 63 * i
          const to = edges[i] === batches[0] ? 55 : 137
          const marked = edges[i] === current && hops >= (i === start ? 1 : 2)
          const bad = b !== edges[i]
          return (
            <g key={id} data-node={id} data-batch={edges[i]} data-traced={marked}>
              <path
                d={'M84 ' + y + ' C150 ' + y + ' 176 ' + to + ' 246 ' + to}
                fill="none"
                stroke={bad ? 'var(--route-error)' : marked ? 'var(--blue)' : 'var(--muted)'}
                strokeWidth={marked ? 4 : 1.5}
                strokeDasharray={bad ? '5 4' : undefined}
                opacity={marked || bad ? 1 : 0.5}
              />
              {marked && (
                <text x="103" y={y - 8} className={bad ? 'bad' : 'strong'}>
                  {i === start ? '① →' : '② ←'}
                </text>
              )}
              <rect
                x="6"
                y={y - 20}
                width="78"
                height="40"
                rx="12"
                className={start === i ? 'origin' : marked ? 'hot' : ''}
              />
              <text x="45" y={y + 5} className={start === i ? 'origin' : ''}>
                {id}
              </text>
            </g>
          )
        })}
        {batches.map((batch, i) => (
          <g key={batch}>
            <rect
              x="246"
              y={35 + 82 * i}
              width="80"
              height="40"
              rx="12"
              className={hops && current === batch ? 'hot' : ''}
            />
            <text x="286" y={60 + 82 * i}>
              {batch}
            </text>
          </g>
        ))}
      </svg>
      <div className="ae-map-caption">
        <span>
          {error ? '虚线是待核对的边。AX3 原文写的是蓝批。' : '已移除 AX3 → 红批，按原文接回蓝批。'}
        </span>
        <button onClick={correct}>{error ? '移除错误边' : '重新接错'}</button>
      </div>
    </div>
  )
}

export function Checkpoints({
  at,
  saved,
  spent,
  actions,
}: {
  at: number
  saved: number
  spent: number
  actions: number[]
}) {
  const labels = ['查订单', '查制度', '等确认']
  return (
    <section className="ae-map" aria-label="运行位置与已花费的次数">
      <ol className="ae-rail">
        {labels.map((s, i) => (
          <li key={s} aria-current={i === at ? 'step' : undefined} data-done={i < at}>
            <b>{s}</b>
            <span>{i === at ? '停在这里' : i < at ? '已完成' : '还没到'}</span>
            {i < saved && <span>✓ 已保存</span>}
          </li>
        ))}
      </ol>
      <div className="ae-cost">
        {[0, 1].map((i) => (
          <div key={i} data-spent={i < spent}>
            第 {i + 1} 次 · {i < spent ? labels[actions[i]] : '可用'}
          </div>
        ))}
      </div>
      <small>上排是程序能接着做的步骤。下排是已经花掉的机会，恢复进度不会退回次数。</small>
    </section>
  )
}

export function Decision({
  order,
  choice,
  actions,
}: {
  order: number
  choice: number
  actions: string[]
}) {
  const source = ['已受理 R7', '尚未申请', '查询超时'][order]
  const selected = choice >= 0
  return (
    <div className="ae-map">
      <svg
        role="img"
        viewBox="0 0 352 174"
        aria-label={
          '查单结果是' +
          source +
          (selected ? ',推荐' + actions[order] + '，你选了' + actions[choice] : '，请先选一个动作')
        }
      >
        {actions.map((name, i) => {
          const y = 27 + i * 60
          const recommended = selected && i === order
          const wrong = selected && choice === i && !recommended
          return (
            <g key={i} data-route={recommended ? 'recommended' : wrong ? 'mismatch' : 'other'}>
              <path
                d={'M100 87 C141 87 134 ' + y + ' 174 ' + y}
                fill="none"
                stroke={recommended ? 'var(--blue)' : wrong ? 'var(--route-error)' : 'var(--muted)'}
                opacity={recommended || wrong ? 1 : 0.42}
                strokeWidth={recommended || wrong ? 4 : 1.5}
                strokeDasharray={wrong ? '5 4' : undefined}
              />
              <rect
                x="174"
                y={y - 21}
                width="172"
                height="42"
                rx="12"
                className={recommended ? 'hot' : wrong ? 'miss' : ''}
              />
              <text x="260" y={y + 5}>
                {recommended ? '✓ ' : wrong ? '? ' : ''}
                {name}
              </text>
            </g>
          )
        })}
        <rect x="4" y="66" width="96" height="42" rx="12" className="origin" />
        <text x="52" y="92" className="origin">
          {source}
        </text>
      </svg>
      <small>
        {!selected
          ? '先做选择，再比对回执允许的路线。'
          : order === choice
            ? '✓ 你的选择与回执一致。'
            : '虚线是你的选择。✓ 标的是根据回执可走的路线。'}
      </small>
    </div>
  )
}
