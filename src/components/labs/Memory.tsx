import { useState } from 'react'
const messages = [
  '订单 AX1234',
  '音箱外壳裂了',
  '我申请换货',
  '已上传包装照片',
  '补一张发票',
  '我改成退款',
  '多久能审核',
  '通知发邮件',
  '能补充材料吗',
  '现在怎么处理',
]
export default function Memory({ id }: { id: string }) {
  const [step, set] = useState(id === '3.04' ? 0 : 6)
  const [cap, budget] = useState(640)
  const [out, allocate] = useState(128)
  const [docs, reserve] = useState(192)
  const [other, switchUser] = useState(false)
  const [keep, update] = useState(true)
  if (id === '3.04') {
    const history = ['尚未授权', '短信', '邮件', '已撤回']
    return (
      <div className="pad stack">
        <b>订单 AX1234 · 提醒渠道</b>
        <div className="row">
          {['重置', '同意短信', '改为邮件', '撤回同意'].map((t, i) => (
            <button
              key={t}
              className="chip"
              aria-pressed={!other && step === i}
              disabled={other || (i !== 0 && i !== step + 1)}
              onClick={() => set(i)}
            >
              {t}
            </button>
          ))}
        </div>
        <label>
          <input type="checkbox" checked={other} onChange={() => switchUser(!other)} />{' '}
          改用另一用户发起会话
        </label>
        {other && <p role="status">B 是只读对照，切回 A 后才能更改偏好或重置。</p>}
        <div className="summary">
          当前用户 {other ? 'B' : 'A'}　版本 {other ? 0 : step}{'　'}
          {other ? history[0] : history[step]}
        </div>
        <div>
          发给模型的偏好{'　'}
          {!other && (step === 1 || step === 2) ? '使用' + history[step] + '通知' : '空'}
        </div>
        <p>
          旧摘要（A，版本 1）{'　'}
          {!other && step === 1 ? '版本匹配，可用' : '作用域或版本不符，不可用'}
        </p>
      </div>
    )
  }
  const cost = 80,
    system = 64,
    total = id === '3.01' ? cap : 640
  const evidence = id === '3.02' ? docs : 0
  const used = step * cost + system + out + evidence
  const free = total - system - evidence - out
  const count = Math.max(0, Math.floor(free / cost))
  const cutoff = Math.max(0, step - count)
  const reduced = Math.floor((free - 40) / cost)
  const pieces = [
    ['指令', system, '#8392da'],
    ['证据', evidence, '#18a998'],
    ['回复', out, '#f99b49'],
    ['历史', step * cost, '#7058e9'],
  ] as const
  return (
    <div className="pad stack">
      <b>教学预算 · 每轮按 80 Token 计算</b>
      <label>
        历史问答 {step} 轮
        <input
          type="range"
          className="field"
          min={1}
          max={10}
          value={step}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      {id === '3.01' && (
        <label>
          总窗口 {cap}
          <input
            type="range"
            className="field"
            min={320}
            max={1200}
            step={16}
            value={cap}
            onChange={(e) => budget(+e.target.value)}
          />
        </label>
      )}
      {id === '3.02' && (
        <label>
          条款证据 {docs}
          <input
            type="range"
            className="field"
            min={0}
            max={384}
            step={16}
            value={docs}
            onChange={(e) => reserve(+e.target.value)}
          />
        </label>
      )}
      <label>
        回复预留 {out}
        <input
          type="range"
          className="field"
          min={64}
          max={320}
          step={16}
          value={out}
          onChange={(e) => allocate(+e.target.value)}
        />
      </label>
      <div className="flex overflow-hidden rounded-xl h-5">
        {pieces.map(([tag, n, bg]) => (
          <span
            key={tag}
            style={{ width: (n / Math.max(total, used)) * 100 + '%', background: bg }}
          />
        ))}
      </div>
      <div className="row">
        {pieces.map(([tag, n, bg]) => (
          <span key={tag} style={{ borderLeft: '7px solid ' + bg, paddingLeft: 6 }}>
            {tag} {n}
          </span>
        ))}
      </div>
      <div className="summary">
        {used} / {total} Token{'　'}
        {free < 0
          ? '固定项已超预算，停止组装'
          : used > total
            ? '超出 ' + (used - total) + '，需移除 ' + cutoff + ' 轮'
            : '余量 ' + (total - used)}
        <br />第 {count + 1} 轮开始放不下全部历史
      </div>
      {free >= 0 && (
        <div>
          滑窗保留　{messages.slice(cutoff, step).join('　·　') || '空'}
          <br />
          已移出　{messages.slice(0, cutoff).join('　·　') || '空'}
        </div>
      )}
      {id === '3.03' && (
        <>
          <label>
            <input type="checkbox" checked={keep} onChange={() => update(!keep)} /> 摘要保留订单号
          </label>
          <div>
            摘要方案{'　'}
            {cutoff === 0
              ? '历史完整，暂不摘要'
              : reduced < 0
                ? '摘要本身已放不下'
                : '额外占 40 Token，保留最近 ' +
                  reduced +
                  ' 轮。摘要内容　' +
                  (keep ? 'AX1234，' : '') +
                  '音箱售后。'}
          </div>
          <strong>
            还能从摘要方案找回订单号吗？{cutoff === 0 || (keep && reduced >= 0) ? '可以' : '不能'}
          </strong>
        </>
      )}
      <small>这里按固定长度模拟历史，未计真实聊天模板。本机课再用模型分词器逐轮核对。</small>
    </div>
  )
}
