import { useState, useEffect } from 'react'
import { pairs } from '../lib/contrast-lab'
import './contrast-lab.css'
function Experiment({ index, ready }: { index: number; ready: boolean }) {
  const pair = pairs[index]
  const [changes, choose] = useState([false, false])
  const [baseline, keep] = useState([false, false])
  const before = pair.show(baseline[0], baseline[1])
  const after = pair.show(changes[0], changes[1])
  return (
    <fieldset disabled={!ready} className="contrast-main station" aria-label="对照条件">
      <span className="eyeline">
        实验 {String(index + 1).padStart(2, '0')} / {pairs.length}
      </span>
      <h2>{pair.title}</h2>
      <p>{pair.task}</p>
      <div className="contrast-knobs">
        {pair.options.map((label, i) => (
          <label key={label}>
            <input
              type="checkbox"
              checked={changes[i]}
              onChange={() => choose(changes.map((v, j) => (j === i ? !v : v)))}
            />
            {label}
          </label>
        ))}
      </div>
      <div className="contrast-flow" aria-live="polite" aria-atomic="true">
        {pair.names.map((heading, i) => (
          <div key={heading} data-modified={before[i] !== after[i]}>
            <b>{heading}</b>
            <p key={after[i]}>{after[i]}</p>
          </div>
        ))}
        <section>
          <b>当前结果</b>
          <p key={after[2]}>{after[2]}</p>
          <small>对照结果 · {before[2]}</small>
        </section>
      </div>
      <p className="fine">
        {changes.some((b, i) => b !== baseline[i])
          ? ['左侧材料', '右侧材料', '最终结果']
              .map((label, i) =>
                before[i] !== after[i] ? (i < 2 ? pair.names[i].split(' · ')[0] : label) : '',
              )
              .filter(Boolean)
              .join('、') + ' 有变化。'
          : '两个条件都与对照一致。'}
      </p>
      <div className="g-buttons">
        <button type="button" onClick={() => keep(changes)}>
          保留当前对照
        </button>
        <button
          type="button"
          onClick={() => {
            choose([false, false])
            keep([false, false])
          }}
        >
          重置实验
        </button>
      </div>
      <details>
        <summary>为什么？还有什么局限？</summary>
        <p>{pair.why}</p>
      </details>
      <div className="g-links">
        <a href={'/start/' + pair.lesson + '/'}>回到相关课程</a>
        {index + 1 < pairs.length && <a href={'#' + pairs[index + 1].key}>下一组 →</a>}
      </div>
    </fieldset>
  )
}
export default function ContrastLab() {
  const [index, select] = useState(0)
  const [ready, enable] = useState(false)
  useEffect(() => {
    function open() {
      const next = pairs.findIndex((p) => p.key === location.hash.slice(1))
      select(Math.max(0, next))
    }
    open()
    enable(true)
    window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [])
  return (
    <div className="contrast-book">
      <nav aria-label="选择概念对照">
        {pairs.map((p, i) => (
          <a key={p.key} href={'#' + p.key} aria-current={index === i ? 'true' : undefined}>
            {p.title}
          </a>
        ))}
      </nav>
      <label className="contrast-select">
        切换实验
        <select
          disabled={!ready}
          value={pairs[index].key}
          onChange={(e) => (location.hash = e.target.value)}
        >
          {pairs.map((p, i) => (
            <option key={p.key} value={p.key}>
              {i + 1}. {p.title}
            </option>
          ))}
        </select>
      </label>
      <div aria-hidden="true">
        {pairs.map((p) => (
          <div key={p.key} id={p.key} style={{ scrollMarginTop: 100 }} />
        ))}
      </div>
      <Experiment key={index} index={index} ready={ready} />
    </div>
  )
}
