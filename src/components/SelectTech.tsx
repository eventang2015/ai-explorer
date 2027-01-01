import { useState, useEffect } from 'react'
import { needs } from '../data/stops'
import './discovery.css'
const order = [4, 0, 8, 1, 5, 2, 7, 3, 9, 6]
export default function SelectTech() {
  const [n, step] = useState(0)
  const [selected, choose] = useState(-1)
  const [ready, start] = useState(false)
  const [done, mark] = useState<number[]>([])
  useEffect(() => start(true), [])
  const i = order[n]
  function move(to: number) {
    choose(-1)
    step(to)
  }
  return (
    <section className="solo" id="select-tech">
      <p className="eyeline">
        选型练习　/　本轮答对 {done.length} / {needs.length}
      </p>
      <h2>需求变了，先补什么？</h2>
      <p className="fine">
        学完再试。只选最直接解决眼前问题的一项，其他组件按需搭配。刷新后可重练。
      </p>
      <fieldset disabled={!ready}>
        <legend className="sr-only">技术选择</legend>
        <label>
          第 {n + 1} 题 · {needs[i][0]}
          <select
            aria-label="选择最直接的能力"
            value={selected}
            onChange={(e) => {
              const k = Number(e.target.value)
              choose(k)
              if (k === i && !done.includes(i)) mark([...done, i])
            }}
          >
            <option value={-1}>请选择</option>
            {needs.map((row, k) => (
              <option key={row[1]} value={k}>
                {row[1]}
              </option>
            ))}
          </select>
        </label>
        <div role="status">
          {selected >= 0 && (
            <div className="reason">
              {i === selected ? '选对了。' : '再想想，这个选择解决的是另一件事。'}
              {needs[selected][3]}{' '}
              <a href={'/start/' + needs[selected][2] + '/#task'}>去验证这项能力 →</a>
            </div>
          )}
        </div>
        <div className="grade-row">
          <button type="button" disabled={!n} onClick={() => move(n - 1)}>
            上一个需求
          </button>
          <button type="button" className="grade" onClick={() => move((n + 1) % needs.length)}>
            {n === 9 ? '回到第一题' : '下一个需求'}
          </button>
        </div>
      </fieldset>
    </section>
  )
}
