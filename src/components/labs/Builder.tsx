import { useState } from 'react'
export default function Builder({ workflow }: { workflow: boolean }) {
  const choices = workflow
    ? ['查单', '查制度', '审批', '提交']
    : ['鉴权', '检索', '本机模型', '外部模型', '审批', '工单服务']
  const [nodes, set] = useState<string[]>([]),
    [scene, pick] = useState(0)
  const paths = workflow ? ['通过', '拒绝', '材料不足'] : ['仅限本店', '允许发送脱敏材料']
  function add(s: string) {
    if (choices.includes(s) && !nodes.includes(s)) set([...nodes, s])
  }
  function replay() {
    const rows: string[] = []
    for (const n of nodes) {
      const has = (s: string) => rows.includes(s)
      let reason = ''
      if (workflow) {
        if (n === '审批' && (!has('查单') || !has('查制度') || scene === 2)) reason = '材料不足，停止'
        if (n === '审批' && !reason && scene === 1) reason = '审批拒绝，停止'
        if (n === '提交' && !has('审批')) reason = '缺少审批'
      } else {
        if (n !== '鉴权' && !has('鉴权')) reason = '请在读取资料之前鉴权'
        if (n.endsWith('模型') && !has('检索')) reason = '没有检索到材料'
        if (n === '外部模型' && scene === 0) reason = '已拦截跨门店边界的数据传输'
        if (n === '审批' && !has('本机模型') && !has('外部模型')) reason = '缺少待审提案'
        if (n === '工单服务' && !has('审批')) reason = '写入前缺少审批'
      }
      if (reason) return [...rows, n + ' · ' + reason]
      rows.push(n)
      if (n === '提交' || n === '工单服务') return [...rows, '模拟提交 1 次，停止']
    }
    return [...rows, '请继续连接节点']
  }
  return (
    <div className="stack pad">
      <small>拖入下方区域或点按添加。按添加顺序自动连线，使用 × 移除。只模拟信息流。</small>
      <div className="row">
        {choices.map((n) => (
          <button
            key={n}
            className="chip"
            draggable
            disabled={nodes.includes(n)}
            onDragStart={(e) => e.dataTransfer.setData('text/plain', n)}
            onClick={() => add(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <div
        className="case row"
        style={{ minHeight: 94, borderStyle: 'dashed' }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          add(e.dataTransfer.getData('text/plain'))
        }}
      >
        开始{' '}
        {nodes.map((n) => (
          <span key={n} className="row">
            →{' '}
            <button
              className="chip"
              aria-label={'移除' + n}
              onClick={() => set(nodes.filter((x) => x !== n))}
            >
              {n === '外部模型' ? '出界 · ' + n : n} ×
            </button>
          </span>
        ))}
      </div>
      <div className="row">
        {paths.map((s, i) => (
          <button key={s} className="chip" aria-pressed={scene === i} onClick={() => pick(i)}>
            {s}
          </button>
        ))}
      </div>
      <div className="summary" aria-live="polite">
        {replay().join(' → ')}
      </div>
      <button className="chip" onClick={() => set(nodes.slice(0, -1))} disabled={!nodes.length}>
        撤回一步
      </button>
    </div>
  )
}
