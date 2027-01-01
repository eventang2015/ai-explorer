import { useEffect, useState, useRef } from 'react'
import { policyText, indexOfPolicy, findPassage } from '../lib/manual-index'
import './atlas.css'
export default function BuildIndex() {
  const [ready, enable] = useState(false)
  useEffect(() => enable(true), [])
  const [cut, slice] = useState(1),
    [built, build] = useState(false)
  const [topic, ask] = useState(-1),
    [adjacent, join] = useState(false)
  const result = topic < 0 ? null : findPassage(cut, topic, adjacent)
  const box = useRef<HTMLDetailsElement>(null)
  const missed = useRef(false)
  useEffect(() => {
    if (topic !== 0 || !built) return
    if (cut === 1 && !adjacent) missed.current = true
    else if (missed.current)
      box.current?.dispatchEvent(new CustomEvent('ae:followup', { bubbles: true }))
  }, [topic, cut, built, adjacent])
  const [prior, keep] = useState('')
  return (
    <details ref={box} data-followup-lab className="atlas" id="build-index">
      <summary>拆开看 · 亲手切分一份制度，建立小知识库</summary>
      {!ready && <p role="status">正在准备实验，稍后就可以切分了。</p>}
      <h3>① 选断点</h3>
      <p>只用现行的照片和退款规定。先从句中切开，等会再试句末。改断点后需要重新建库。</p>
      <p className="trace-box">
        {policyText.map((s, i) => (
          <span key={i}>
            {s}
            {i < 2 && (
              <button
                data-split={i + 1}
                disabled={!ready}
                aria-pressed={cut === i + 1}
                onClick={() => {
                  slice(i + 1)
                  build(false)
                  ask(-1)
                  join(false)
                }}
              >
                {i === 0 ? '句中切' : '句末切'}
              </button>
            )}
          </span>
        ))}
      </p>
      <h3>② 转换为数字，存到本页的表里</h3>
      <p>
        看每段有没有「破损」和「退款」。有记 1，没有记
        0。两个数按顺序排好，就是这张教学表的向量。这里手写规则，不跑模型。
      </p>
      <div className="g-buttons">
        <button
          disabled={!ready}
          onClick={() => {
            build(true)
            ask(-1)
            join(false)
          }}
        >
          建立索引
        </button>
      </div>
      {built ? (
        <>
          {indexOfPolicy(cut).map((r, i) => (
            <p key={r.id} className="trace-box">
              <b>
                {r.id} · ({r.vector.join('，')})
              </b>
              　{r.text}
              {result && (
                <>
                  <br />
                  与问题的点积　{result.query
                    .map((n, j) => n + ' × ' + r.vector[j])
                    .join(' + ')} = {result.ranked[i].score}
                  {i === result.top ? '　✓ 取回' : ''}
                </>
              )}
            </p>
          ))}
          <h3>③ 换个问题，只取最高分的一段</h3>
          <div className="g-buttons">
            {['破损要拍什么？', '退款退到哪里？'].map((label, i) => (
              <button
                key={i}
                aria-pressed={topic === i}
                onClick={() => {
                  ask(i)
                  join(false)
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {result && (
            <>
              <label className="mini-check">
                <input type="checkbox" checked={adjacent} onChange={() => join(!adjacent)} />
                一并取回相邻段
              </label>
              <p>问题向量　({result.query.join('，')})</p>
              <p>送进上下文　{result.context}</p>
              <h3>④ 用固定模板组织回答，回到原文检查</h3>
              <p data-live-detail role="status">
                {result.answer}　依据 · {result.source}
              </p>
              <button
                onClick={() =>
                  keep(
                    (cut === 1 ? '句中' : '句末') + '切分，' + result.source + '。' + result.answer,
                  )
                }
              >
                保留这版答复
              </button>
              <p>
                {!missed.current && cut === 2
                  ? '先试一次句中切分，取回不完整的答复，再改回句末。'
                  : '为什么两段明明都入了库，还可能少一张照片？'}
                试试带上相邻段，或者回到第 ① 步改断点。多带原文也会占窗口。
              </p>
            </>
          )}
        </>
      ) : (
        <p data-live-detail>索引待建立 · 当前两段还不能用于回答。</p>
      )}
      {prior && <p className="symptom">之前　{prior}</p>}
    </details>
  )
}
