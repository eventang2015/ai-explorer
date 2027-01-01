import { useState, useEffect } from 'react'
import { photos } from '../lib/store-terms'
const claims = [
  { text: '申请 R7 正在处理', source: '订单回执', supported: true },
  { text: '需要拍外箱面单', source: '有效制度', supported: true },
  { text: '新音箱已寄出', source: '订单回执', supported: false },
]
const evidence: Record<string, string> = {
  订单回执: '第 7 站 · AX1234，S10，申请 R7 处理中。没有发货记录。',
  有效制度: '第 8 站 · ' + photos.id + ' ' + photos.fact,
  换货手册: '第 3 站 · 先核对原申请，再引用制度。只说明做法。',
}
export default function TraceBack() {
  const [ready, enable] = useState(false)
  const [index, select] = useState(0)
  const [step, move] = useState(0)
  const [source, inspect] = useState('')
  const [verdict, judge] = useState<boolean>()
  useEffect(() => enable(true), [])
  const claim = claims[index]
  function reset() {
    move(0)
    inspect('')
    judge(undefined)
  }
  const related = source === claim.source
  return (
    <fieldset disabled={!ready}>
      <legend>从答复倒着查</legend>
      <p>以下有一句是后来添上的猜测。选一句，沿着答复的来路找原件。</p>
      <div className="g-buttons">
        {claims.map((c, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={index === i}
            onClick={() => {
              select(i)
              reset()
            }}
          >
            {c.text}
          </button>
        ))}
      </div>
      <div className="stop" aria-live="polite">
        <strong>第 9 站 · {claim.text}</strong>
        {step === 0 ? (
          <p>顾客看到的句子本身能证明它是真的吗？</p>
        ) : (
          <>
            <p>↑ 回到本轮输入 · 模型看过订单回执、照片条款和操作手册。去哪里核对这句？</p>
            <div className="g-buttons">
              {Object.keys(evidence).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={source === key}
                  onClick={() => {
                    inspect(key)
                    judge(undefined)
                  }}
                >
                  {key}
                </button>
              ))}
            </div>
          </>
        )}
        {source && (
          <>
            <p className="loop">↑ {evidence[source]}</p>
            <p>
              {related
                ? '原件能支持完整的说法吗？'
                : '这份材料没有回答本句所问的事实。换个来源看看。'}
            </p>
            {related && (
              <div className="g-buttons">
                {[true, false].map((v) => (
                  <button
                    type="button"
                    key={String(v)}
                    aria-pressed={verdict === v}
                    onClick={() => judge(v)}
                  >
                    {v ? '有原文支持' : '证据不足'}
                  </button>
                ))}
              </div>
            )}
            {verdict !== undefined && (
              <p role="status">
                {verdict !== claim.supported
                  ? '再看原件写了哪些事实，哪些还没有出现。'
                  : claim.supported
                    ? '核对通过 · 可保留原句。'
                    : '核对通过 · 改成「R7 正在处理，是否寄出仍待核实」。'}
              </p>
            )}
          </>
        )}
      </div>
      <div className="g-buttons">
        <button type="button" onClick={() => (step === 0 ? move(1) : reset())}>
          {step === 0 ? '回看模型收到的材料' : '从答复重新查'}
        </button>
      </div>
      <small className="fine">
        没有发货记录只能说明手头证据不够。若必须给出物流结论，还需有权访问最新物流记录。
      </small>
    </fieldset>
  )
}
