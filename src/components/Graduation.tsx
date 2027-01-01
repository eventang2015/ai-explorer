import { useEffect, useRef, useState } from 'react'
import {
  assess,
  completed,
  emptyDraft,
  grade,
  missionKeys,
  missions,
  newPortfolio,
  permissionLabel,
  readPortfolio,
  switches,
  type Draft,
  type Portfolio,
} from '../lib/assembly'
import { architecture, diagram, labels, report, tradeoff } from '../lib/design-report'
import { read, save } from '../lib/learn'
import './action-board.css'

function download(name: string, type: string, content: string) {
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

export default function Graduation() {
  const [project, show] = useState(newPortfolio)
  const [stored, setStored] = useState<boolean>()
  const [hint, level] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => show(readPortfolio(read('0.06').design)), [])
  const { active, drafts, legacy } = project
  const current = drafts[active]
  const { parts, tested } = current
  const mission = missions[active]
  const passed = completed(drafts)
  const results = tested ? assess(active, current) : []
  function keep(next: Portfolio) {
    show(next)
    setStored(save('0.06', { design: JSON.stringify(next) }))
  }
  function edit(patch: Partial<Draft>, run = false) {
    const next = { ...drafts, [active]: { ...current, ...patch, tested: run } }
    keep({ ...project, drafts: next })
    if (run && completed(next).length === missionKeys.length)
      root.current
        ?.closest('#assembly')
        ?.dispatchEvent(
          new CustomEvent('ae:task', { bubbles: true, detail: { id: '0.06', pass: true } }),
        )
  }
  return (
    <div className="act-board act-design" ref={root}>
      <h3>同一间店，三种助手</h3>
      <p>分别完成三张委托。每个组件占 1 点维护预算。权限单独算，只开任务需要的权限。</p>
      {legacy && (
        <details>
          <summary>
            已保留旧版换货设计
            {legacy.tested
              ? ' · 原检查通过 ' + grade(legacy.parts).filter((c) => c.pass).length + ' / 6'
              : ''}
          </summary>
          <p>原组件已带到「办理换货」。新版单独检查权限和预算，原有学习记录仍保留。</p>
          <p>{legacy.parts.map((k) => labels[k]).join('、') || '原设计为空'}</p>
        </details>
      )}
      <div className="g-buttons">
        {missionKeys.map((id) => (
          <button
            type="button"
            key={id}
            aria-label={missions[id].title}
            aria-pressed={active === id}
            onClick={() => {
              keep({ ...project, active: id })
              level(0)
            }}
          >
            {passed.includes(id) ? '✓ ' : ''}
            {missions[id].title}
          </button>
        ))}
      </div>
      <p className="act-ticket">{mission.goal}</p>
      <div className="act-builder">
        <div>
          <fieldset className="toggles">
            <legend>
              选择组件 · {parts.length} / {mission.budget} 点
            </legend>
            {switches.map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={parts.includes(k)}
                  onChange={(e) =>
                    edit({ parts: e.target.checked ? [...parts, k] : parts.filter((v) => v !== k) })
                  }
                />
                <span>{labels[k]}</span>
              </label>
            ))}
          </fieldset>
          <fieldset className="toggles">
            <legend>授予应用的权限</legend>
            <label>
              <input
                type="checkbox"
                checked={current.canRead}
                onChange={(e) => edit({ canRead: e.target.checked })}
              />
              允许查单
            </label>
            <label>
              <input
                type="checkbox"
                checked={current.canWrite}
                onChange={(e) => edit({ canWrite: e.target.checked })}
              />
              允许提交
            </label>
          </fieldset>
        </div>
        <figure className="act-map" aria-label="助手架构图">
          <figcaption>架构图 · {mission.title}</figcaption>
          {architecture(current).map(({ title, detail, on }) => (
            <div key={title} className="act-layer" data-on={on}>
              <span>{title}</span>
              <b key={detail}>{detail}</b>
            </div>
          ))}
          <p>
            {parts.length > mission.budget
              ? '已超预算。先看看哪些组件在这次任务里没有出力。'
              : parts.length
                ? '每次调用工具仍要检查当前顾客的权限。'
                : '从空白开始，试着只放必要的组件。'}
          </p>
        </figure>
      </div>
      <div className="g-buttons">
        <button type="button" className="act-main" onClick={() => edit({}, true)}>
          检查当前方案
        </button>
        <button type="button" onClick={() => level((hint + 1) % 3)}>
          {['给点提示', '再给一步', '收起提示'][hint]}
        </button>
        <button
          type="button"
          disabled={
            !tested && !parts.length && !current.canRead && !current.canWrite && !current.reason
          }
          onClick={() => {
            edit(emptyDraft())
            level(0)
          }}
        >
          清空当前方案
        </button>
      </div>
      {hint > 0 && (
        <p className="act-ticket" role="status">
          {mission.hints[hint - 1]}
        </p>
      )}
      <div id="graduation-result" role="status">
        <strong>
          {mission.title} · 共通过 {passed.length} / 3
        </strong>
        <p>
          {mission.title} ·{' '}
          {tested
            ? (passed.includes(active) ? '已通过' : '待调整') +
              '，检查通过 ' +
              results.filter((r) => r.pass).length +
              ' / ' +
              results.length
            : '待检查 · 修改后请重新运行'}
        </p>
        <span>
          {stored === false ? '本机存储不可用，仅保留在当前页面。' : '作品随进度保存在此浏览器。'}
        </span>
      </div>
      {tested && (
        <>
          <p>{tradeoff(active, current)}</p>
          <ol className="act-results">
            {results.map((r) => (
              <li key={r.name} data-pass={r.pass}>
                <b>
                  {r.pass ? '✓ 通过' : '待修'} · {r.name}
                </b>
                <p>{r.trace}</p>
                {!r.pass && (
                  <details>
                    <summary>怎么调整？</summary>
                    <p>{r.hint}</p>
                  </details>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
      <label className="act-input act-reason">
        我的取舍 · {mission.title}（可选）
        <input
          type="text"
          maxLength={60}
          autoComplete="off"
          value={current.reason ?? ''}
          placeholder="为什么留下这些组件？"
          onChange={(e) =>
            keep({
              ...project,
              drafts: { ...drafts, [active]: { ...current, reason: e.target.value } },
            })
          }
        />
      </label>
      <p className="act-note">最多 60 字，随浏览器进度、备份和报告保存。请只写虚构案例。</p>
      <details>
        <summary>比较三套方案</summary>
        <div className="act-compare">
          {missionKeys.map((id) => {
            const draft = drafts[id]
            return (
              <div key={id}>
                <strong>
                  {missions[id].title} ·{' '}
                  {passed.includes(id) ? '已通过' : draft.tested ? '待调整' : '待检查'}
                </strong>
                <p>
                  预算 {draft.parts.length} / {missions[id].budget} · {permissionLabel(draft)}
                </p>
                <p>{draft.parts.map((k) => labels[k].split(' ')[0]).join('、') || '未配置组件'}</p>
                {draft.reason && <p>我的理由 · {draft.reason}</p>}
              </div>
            )
          })}
        </div>
      </details>
      <div className="g-buttons">
        <button
          type="button"
          onClick={() =>
            download('ai-explorer-' + active + '.svg', 'image/svg+xml', diagram(active, current))
          }
        >
          下载当前架构图
        </button>
        <button
          type="button"
          onClick={() => download('ai-explorer-report.txt', 'text/plain', report(project))}
        >
          下载三套方案报告
        </button>
      </div>
      <p className="fine">
        按职责分层绘图。每套方案使用独立虚构样例。点数用来练习取舍，不代表实际开销。
      </p>
    </div>
  )
}
