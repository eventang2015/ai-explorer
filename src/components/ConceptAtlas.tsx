import { useState, useEffect, useRef } from 'react'
import { concepts } from '../data/relations'
import { read, type Progress } from '../lib/learn'
import { needsWork, isDue } from '../lib/recall'
import { outcome, revisit } from '../lib/mastery'
import './atlas.css'
type Page = { id: string; href: string; group: string }
export default function ConceptAtlas({ pages }: { pages: Page[] }) {
  const [selected, pick] = useState(0),
    [edge, open] = useState(0),
    [rows, update] = useState<Progress[]>([])
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    function load() {
      const id = new URLSearchParams(location.search).get('lesson')
      const index = pages.findIndex((p) => p.id === id)
      pick(Math.max(0, index))
      open(0)
      if (index >= 0 && !location.hash && matchMedia('(max-width:780px)').matches)
        requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'start' }))
    }
    const refresh = () => update(pages.map((p) => read(p.id)))
    load()
    refresh()
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('popstate', load)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('popstate', load)
    }
  }, [pages])
  function jump(i: number) {
    pick(i)
    open(0)
    history.replaceState({}, '', '?lesson=' + pages[i].id)
    if (matchMedia('(max-width:780px)').matches) panel.current?.scrollIntoView({ block: 'start' })
  }
  const r = rows[selected] ?? {},
    page = pages[selected]
  const [title, meaning, x, first, y, second] = concepts[selected]
  const practical = (n: number) => (n === 23 ? '#industry' : '#applied')
  const lit = (v: Progress) => !!v.operated || !!v.applied
  const weak = rows.flatMap((r, i) => (revisit(r) || needsWork(r) ? [i] : []))
  return (
    <fieldset className="atlas" disabled={!rows.length}>
      <legend className="sr-only">逐讲查看技术关系</legend>
      <p className="fine" role="status">
        {rows.length
          ? '已动手点亮 ' +
            rows.filter(lit).length +
            ' / 24　·　未借提示完成新场景 ' +
            rows.filter((v) => v.applied && !v.appliedHint).length +
            ' 讲'
          : '读取当前浏览器的记录…'}
      </p>
      <div className="atlas-layout">
        <div className="pane" id="all-topics">
          {[...new Set(pages.map((p) => p.group))].map((group) => (
            <section key={group} className="cluster">
              <h2>{group}</h2>
              <div className="points">
                {pages.map((p, i) => {
                  const s = rows[i] ?? {}
                  return (
                    p.group === group && (
                      <button
                        key={i}
                        data-concept={i + 1}
                        data-lit={lit(s)}
                        aria-pressed={selected === i}
                        onClick={() => jump(i)}
                      >
                        <small>
                          {String(i + 1).padStart(2, '0')} ·{' '}
                          {revisit(s)
                            ? '再看一遍'
                            : s.applied && !s.appliedHint
                              ? '独立实操 ✓'
                              : lit(s)
                                ? '已动手'
                                : s.visited
                                  ? '已读到'
                                  : '待探索'}
                        </small>
                        {concepts[i][0]}
                      </button>
                    )
                  )
                })}
              </div>
            </section>
          ))}
        </div>
        <aside ref={panel} className="pane" aria-live="polite" id="selected-topic">
          <span className="eyeline">
            第 {selected + 1} 讲 · {outcome(r)}
          </span>
          <h2>{title}</h2>
          <p>{meaning}</p>
          <b>点一条连线，看它们有什么关系</b>
          <div className="relation">
            {[x, y].map((v, i) => (
              <button key={v} aria-pressed={i === edge} data-edge={v} onClick={() => open(i)}>
                ↔ {concepts[v - 1][0]}
              </button>
            ))}
          </div>
          <div className="trace-box" data-relation>
            {edge ? second : first}
            <p>
              <button onClick={() => jump((edge ? y : x) - 1)}>
                沿这条线去第 {edge ? y : x} 讲 →
              </button>
            </p>
          </div>
          <div className="g-links">
            <a href={page.href + '#task'}>打开实验</a>
            <a href={page.href + practical(selected)}>换个场景动手</a>
            <a href={page.href + '#unknown'}>陌生任务</a>
            <a href="/start/review/">隔天再试 · 到期 {rows.filter((r) => isDue(r)).length} 讲</a>
            <a href="#all-topics">回到全图</a>
          </div>
          <a className="jump" href="#flow">
            拆掉一个部件试试 ↓
          </a>
        </aside>
      </div>
      {weak.length > 0 && (
        <>
          <h2>这些地方值得再试一次</h2>
          <p className="fine">上次答错、重试或看过线索的内容，优先回到出错步骤，再用新场景检验。</p>
          <div className="g-links">
            {weak.map((i) => (
              <a
                key={i}
                href={
                  pages[i].href +
                  (revisit(rows[i]) === '#applied'
                    ? practical(i)
                    : revisit(rows[i]) || (rows[i].missedRecall ? '#reason' : '#unknown'))
                }
              >
                {i + 1} · {concepts[i][0]} {needsWork(rows[i])}
              </a>
            ))}
          </div>
        </>
      )}
    </fieldset>
  )
}
