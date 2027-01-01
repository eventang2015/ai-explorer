import { useState } from 'react'
const base = '音箱坏了，订单 AX1234。我不想换了，直接退款。'
export function Lifecycle() {
  const [wait, delay] = useState(200)
  const [cut, abort] = useState(false)
  const [when, set] = useState(200)
  const points = [0, 60, wait, wait + 320, wait + 350]
  const events = ['发送消息', '收到响应头', '首字「请」', '收到结束事件', '完成计量']
  const position = cut ? Math.min(when, wait + 120) : when
  return (
    <div className="stack pad">
      <b>模拟传输 · 从发出请求开始计时</b>
      <label>
        首字等待 {wait} ms
        <input
          type="range"
          className="field"
          min="90"
          max="700"
          step="10"
          value={wait}
          onChange={(e) => delay(+e.target.value)}
        />
      </label>
      <label>
        观察时间 {position} ms
        <input
          type="range"
          className="field"
          min="0"
          max={wait + 350}
          value={Math.min(when, wait + 350)}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <label>
        <input type="checkbox" checked={cut} onChange={(e) => abort(e.target.checked)} /> 首字后 120 ms
        取消
      </label>
      <div className="trace">
        {points.map((t, i) => (
          <button className="row" key={i} onClick={() => set(t)}>
            {position >= t ? '✓' : '○'} {events[i]}　{t} ms
            <div
              style={{
                width: Math.max(1, (55 * t) / (wait + 350)) + '%',
                height: 6,
                borderRadius: 4,
                background: position < t ? 'var(--line)' : '#557aff',
              }}
            />
          </button>
        ))}
      </div>
      <div className="summary">
        {cut && position >= wait + 120
          ? '取消，部分正文不得提交'
          : position >= wait + 350
            ? '计量完成'
            : position >= wait + 320
              ? '正文结束，等待计量'
              : position >= wait
                ? '正在接收正文'
                : position >= 60
                  ? '连接就绪，尚无文字'
                  : '等待响应'}
      </div>
    </div>
  )
}
export function Decode() {
  const [split, set] = useState(7)
  const [incremental, toggle] = useState(false)
  const bytes = new TextEncoder().encode('data: 换\n\ndata: 货\n\ndata: 成功\n\n')
  const chunks = [bytes.slice(0, split), bytes.slice(split)]
  const decoder = new TextDecoder()
  const strings = chunks.map((b, i) => decoder.decode(b, { stream: incremental && i === 0 }))
  const events = strings
    .join('')
    .split('\n\n')
    .filter(Boolean)
    .map((s) => s.replace(/^data: /, ''))
  return (
    <div className="pad stack">
      <b>两个网络块，三个 SSE 文本事件</b>
      <label>
        第一块长度 {split} 字节
        <input
          className="field"
          type="range"
          value={split}
          min={1}
          max={bytes.length - 1}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <label>
        <input type="checkbox" checked={incremental} onChange={(e) => toggle(e.target.checked)} />{' '}
        保留解码器中间状态
      </label>
      {chunks.map((b, i) => (
        <div key={i}>
          块 {i + 1} · {b.length} 字节
          <br />
          <code>{[...b].map((v) => v.toString(16).padStart(2, '0')).join(' ')}</code>
          <p>{JSON.stringify(strings[i])}</p>
        </div>
      ))}
      <div className="summary">
        按空行切开　{events.join(' · ')}
        <br />
        拼接结果　{events.join('')}　
        {events.join('') === '换货成功' ? '✓ 已还原' : '字节在字符中间断开了'}
      </div>
      <small>
        这里手写单行 data 教学子集，换行统一为 LF。本机接入还要处理真实服务的帧格式和结束信号。
      </small>
    </div>
  )
}
export function Prompt() {
  const [parts, set] = useState([
    '判断用户当前意图。证据不足时追问。',
    '本店的换货申请需要订单号。',
    '只给出意图和下一步。',
    base,
  ])
  const [enabled, toggle] = useState([true, true, true, true])
  const labels = ['任务', '证据', '输出格式', '用户消息']
  return (
    <div className="pad stack">
      {parts.map((t, i) => (
        <div key={i}>
          <label>
            <input
              type="checkbox"
              checked={enabled[i]}
              onChange={() => toggle(enabled.map((x, j) => (i === j ? !x : x)))}
            />{' '}
            {labels[i]}
          </label>
          <textarea
            className="field"
            aria-label={labels[i]}
            value={t}
            onChange={(e) => set(parts.map((s, j) => (i === j ? e.target.value : s)))}
          />
        </div>
      ))}
      <b>将发出的消息 · 只组装，不发送</b>
      <div className="summary whitespace-pre-wrap">
        system　
        {parts
          .slice(0, 3)
          .filter((_, i) => enabled[i])
          .join('\n')}
        <br />
        user　{enabled[3] ? parts[3] : ''}
      </div>
      {enabled.map((v, i) =>
        v && parts[i].trim() ? null : (
          <small key={i}>
            {
              [
                '任务缺失，无法确认要判断什么',
                '证据缺失，无法据此引用本店条款',
                '输出约定缺失，调用方难以解析',
                '没有待处理的消息',
              ][i]
            }
          </small>
        ),
      )}
    </div>
  )
}
const testInputs = [
  { intent: '退款', orderId: 'AX1234' },
  { intent: '退款' },
  { intent: '退款', orderId: 1234 },
  { intent: '撤单', orderId: null },
  { intent: '退款', orderId: 'AX9876' },
]
export function Validate() {
  const [raw, set] = useState(JSON.stringify(testInputs[0], null, 2))
  const errors: string[] = []
  let accepted = false
  try {
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object' || Array.isArray(data)) errors.push('根节点必须是对象')
    else {
      for (const key of ['intent', 'orderId']) if (!(key in data)) errors.push(key + ' 缺失')
      for (const key of Object.keys(data))
        if (!['intent', 'orderId'].includes(key)) errors.push(key + ' 是多余字段')
      if ('intent' in data && !['退款', '换货', '咨询', '待确认'].includes(data.intent))
        errors.push('intent 不在枚举中')
      if (
        'orderId' in data &&
        data.orderId !== null &&
        (typeof data.orderId !== 'string' || !/^AX\d{4}$/.test(data.orderId))
      )
        errors.push('orderId 应为 AX 加四位数字或 null')
      accepted = data.intent === '退款' && data.orderId === 'AX1234'
    }
  } catch {
    errors.push('JSON 无法解析')
  }
  return (
    <div className="pad stack">
      <p>{base}</p>
      <div className="row">
        {['正确', '缺字段', '类型错误', '未知意图', '凭空编号'].map((label, i) => (
          <button className="chip" key={i} onClick={() => set(JSON.stringify(testInputs[i], null, 2))}>
            {label}
          </button>
        ))}
      </div>
      <textarea
        rows={5}
        className="field font-mono"
        aria-label="待验证的 JSON"
        value={raw}
        onChange={(e) => set(e.target.value)}
      />
      <div aria-live="polite" className="summary">
        {errors.length
          ? errors.join(' · ')
          : '结构合规。' + (accepted ? '与人工参考一致。' : '与原句不符，不能执行。')}
      </div>
      <small>这里逐条手写校验，覆盖必填、类型、枚举、模式与额外字段。内容正确性另作核对。</small>
    </div>
  )
}
export default function Transport({ id }: { id: string }) {
  return id === '2.01' ? (
    <Lifecycle />
  ) : id === '2.02' ? (
    <Decode />
  ) : id === '2.03' ? (
    <Prompt />
  ) : (
    <Validate />
  )
}
