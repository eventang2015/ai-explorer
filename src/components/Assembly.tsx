import { useEffect, useState } from 'react'
import AssemblyGuide from './labs/AssemblyGuide'
import Graduation from './Graduation'
import LibraryAssistant from './Renewal'
import {
  assemble,
  initial,
  full,
  minimal,
  pieces,
  samples,
  type Setup,
  type Piece,
  type Case,
  type Options,
} from '../lib/assembly'
const presets: [string, Setup, Case][] = [
  ['只用模型', minimal, 'photos'],
  ['查制度', { ...minimal, rag: true }, 'photos'],
  ['直接查单', { ...minimal, tool: true }, 'order'],
  ['一起办理', full, 'submit'],
]
export default function Assembly() {
  const [ready, setReady] = useState(false)
  const [mode, chooseMode] = useState<'guide' | 'graduation' | 'industry'>('guide')
  useEffect(() => {
    function followLink() {
      if (
        ['#graduation', '#graduation-result', '#industry', '#industry-result'].includes(
          location.hash,
        )
      ) {
        const target = location.hash.slice(1)
        chooseMode(target.startsWith('industry') ? 'industry' : 'graduation')
        requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView())
      } else if (location.hash === '#assembly') chooseMode('guide')
    }
    followLink()
    setReady(true)
    // Reopening the same hash after switching tabs does not fire hashchange.
    function reopen(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey)
        return
      const link = e.target instanceof Element ? e.target.closest('a[href="#industry"]') : null
      if (link && location.hash === '#industry') followLink()
    }
    document.addEventListener('click', reopen)
    window.addEventListener('hashchange', followLink)
    return () => {
      document.removeEventListener('click', reopen)
      window.removeEventListener('hashchange', followLink)
    }
  }, [])
  const [guided, guide] = useState(true)
  const [setup, configure] = useState(full)
  const [options, change] = useState(initial)
  const [cursor, move] = useState<number | null>(null)
  const [saved, remember] = useState<{
    setup: Setup
    options: Options
    run: ReturnType<typeof assemble>
  }>()
  const run = assemble(setup, options)
  const i = Math.min(cursor ?? run.steps.length - 1, run.steps.length - 1)
  const end = i === run.steps.length - 1
  function update(values: Partial<Options>) {
    change({ ...options, ...values })
    move(null)
  }
  function open(setup: Setup, options: Options) {
    guide(false)
    configure(setup)
    change(options)
    move(null)
  }
  const switches = Object.keys(pieces) as Piece[]
  const diff =
    saved &&
    run.steps.findIndex(
      (x, j) => x.label !== saved.run.steps[j]?.label || x.info !== saved.run.steps[j]?.info,
    )
  return (
    <fieldset className="assembly" disabled={!ready} aria-label="组装售后助手">
      {!ready && <p role="status">正在加载实验，准备好后即可操作。</p>}
      <p className="fine">
        浏览器教学模拟 ·
        选路和回复由预设规则演示，关键词匹配与计数在本页计算。每次修改从头推演，不会访问真实订单。
      </p>
      <div className="g-buttons" id="graduation">
        <button type="button" aria-pressed={mode === 'guide'} onClick={() => chooseMode('guide')}>
          引导与探索
        </button>
        <button
          type="button"
          aria-pressed={mode === 'graduation'}
          onClick={() => chooseMode('graduation')}
        >
          毕业搭建
        </button>
        <button
          type="button"
          id="industry"
          aria-pressed={mode === 'industry'}
          onClick={() => chooseMode('industry')}
        >
          跨行业搭建
        </button>
      </div>
      <div hidden={mode !== 'industry'}>
        <LibraryAssistant />
      </div>
      <div hidden={mode !== 'graduation'}>
        <Graduation />
      </div>
      <div hidden={mode !== 'guide'}>
        {guided ? (
          <>
            <AssemblyGuide explore={open} />
            <b>自由探索 · 从预设直接开始</b>
          </>
        ) : (
          <div className="ga-lead">
            <b>自由探索</b>
            <button
              onClick={() => {
                guide(true)
                remember(undefined)
              }}
            >
              返回六步引导
            </button>
          </div>
        )}
        {!guided && (
          <div className="ga-free-pin" aria-live="polite">
            <b>{end ? run.result : run.steps[i].label + ' · ' + run.steps[i].info}</b>
            {end && (
              <span>
                查单 {run.reads}　写入 {run.writes}　选路 {run.rounds}
              </span>
            )}
          </div>
        )}
        <div className="g-buttons">
          {presets.map(([title, s, task]) => (
            <button
              key={title}
              onClick={() => {
                open(s, { ...initial, task })
              }}
            >
              {title}
            </button>
          ))}
        </div>
        {!guided && (
          <>
            <label className="g-label">
              顾客想做什么？
              <select
                className="field"
                value={options.task}
                onChange={(e) => update({ task: e.target.value as Case, confirmed: false })}
              >
                {Object.entries(samples).map(([key, msg]) => (
                  <option key={key} value={key}>
                    {msg}
                  </option>
                ))}
              </select>
            </label>
            <div className="assembly-grid">
              <div>
                <fieldset className="toggles">
                  <legend>试着拆掉一项</legend>
                  {switches.map((k) => (
                    <label key={k} data-lit={run.steps[i].part === k}>
                      <input
                        type="checkbox"
                        checked={setup[k]}
                        onChange={() => {
                          configure({ ...setup, [k]: !setup[k] })
                          move(null)
                        }}
                      />
                      {pieces[k]}
                    </label>
                  ))}
                </fieldset>
                <fieldset className="toggles">
                  <legend>业务条件</legend>
                  <label>
                    <input
                      type="checkbox"
                      checked={options.allowed}
                      onChange={() => update({ allowed: !options.allowed, confirmed: false })}
                    />
                    有权查这张订单
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      disabled={options.task !== 'submit' || !options.allowed}
                      checked={options.confirmed}
                      onChange={() => update({ confirmed: !options.confirmed })}
                    />
                    模拟确认 AX1234 换货
                  </label>
                  <label>
                    选路上限{' '}
                    <select
                      value={options.budget}
                      onChange={(e) => update({ budget: Number(e.target.value) })}
                    >
                      {[1, 2, 3].map((n) => (
                        <option key={n} value={n}>
                          {n} 次
                        </option>
                      ))}
                    </select>
                  </label>
                </fieldset>
              </div>
              <div className="run">
                <p className="eyeline">
                  {run.dynamic ? '模拟 Agent 选路' : '程序固定路径'} · {i + 1} / {run.steps.length}
                </p>
                <div className="g-buttons">
                  <button onClick={() => move(0)}>从头看</button>
                  <button disabled={i === 0} onClick={() => move(i - 1)}>
                    上一步
                  </button>
                  <button disabled={end} onClick={() => move(i + 1)}>
                    下一步
                  </button>
                  <button onClick={() => move(null)}>跳到最后一步</button>
                </div>
                <div className="now" aria-live="polite">
                  <strong>{run.steps[i].label}</strong>
                  <p>{run.steps[i].info}</p>
                </div>
                {end && (
                  <>
                    <p className="totals">
                      本轮模拟　查单 {run.reads} · 写入 {run.writes} · 模型选路 {run.rounds}
                    </p>
                    <details>
                      <summary>本次材料清单</summary>
                      {run.context.map((c) => (
                        <p key={c}>{c}</p>
                      ))}
                    </details>
                  </>
                )}
                <ol className="history">
                  {run.steps.slice(0, i + 1).map((item, j) => (
                    <li key={j}>
                      <button aria-current={j === i ? 'step' : undefined} onClick={() => move(j)}>
                        <span>{String(j + 1).padStart(2, '0')}</span>
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <div className="g-buttons">
              <button disabled={!end} onClick={() => remember({ run, options, setup })}>
                保留本次对照
              </button>
              <button
                onClick={() => {
                  configure(full)
                  change(initial)
                  move(null)
                  remember(undefined)
                }}
              >
                重置实验
              </button>
            </div>
            {saved && (
              <div className="compare-note" aria-live="polite">
                <b>上一轮 · {samples[saved.options.task]}</b>
                <p>{saved.run.result}</p>
                <p>
                  开启的组件　
                  {switches
                    .filter((k) => saved.setup[k])
                    .map((k) => pieces[k].split(' · ')[0])
                    .join('、') || '无'}
                </p>
                <p>
                  查单 {saved.run.reads} → {run.reads}　写入 {saved.run.writes} → {run.writes}
                </p>
                {diff !== undefined && diff >= 0 ? (
                  <p>
                    首次差异在第 {diff + 1} 步。之前「{saved.run.steps[diff]?.info ?? '结束'}
                    」，现在「
                    {run.steps[diff].info}」
                  </p>
                ) : (
                  <p>两次执行记录一致。这个任务可能没有用到你切换的组件。</p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </fieldset>
  )
}
