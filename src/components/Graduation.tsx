import { useEffect, useRef, useState } from 'react'
import { grade, readDesign, switches, type Piece } from '../lib/assembly'
import { read, save } from '../lib/learn'
import './action-board.css'

const labels: Record<Piece, string> = {
  llm: 'LLM 组织回答',
  rag: 'RAG 查制度',
  tool: '工具 查单与提交',
  workflow: '工作流 核对确认',
  harness: '运行保障 超时恢复',
  memory: '记忆 找回单号',
  mcp: 'MCP 接入服务',
  skill: '手册 指导草拟',
  agent: 'Agent 动态选路',
}
const layers: [string, Piece[]][] = [
  ['组织回答', ['llm', 'skill']],
  ['调度步骤', ['workflow', 'agent']],
  ['取证与办理', ['memory', 'rag', 'tool', 'mcp']],
  ['运行保障', ['harness']],
]
export default function Graduation() {
  const [parts, setParts] = useState<Piece[]>([])
  const [tested, setTested] = useState(false)
  const [stored, setStored] = useState<boolean>()
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const design = readDesign(read('0.06').design)
    setParts(design.parts)
    setTested(design.tested)
  }, [])
  const results = tested ? grade(parts) : []
  const score = results.filter((c) => c.pass).length
  function update(next: Piece[], run = false) {
    setParts(next)
    setTested(run)
    setStored(save('0.06', { design: JSON.stringify({ version: 1, parts: next, tested: run }) }))
    if (run && grade(next).every((c) => c.pass)) {
      root.current
        ?.closest('#assembly')
        ?.dispatchEvent(
          new CustomEvent('ae:task', { bubbles: true, detail: { id: '0.06', pass: true } }),
        )
    }
  }
  return (
    <div className="act-board act-design" ref={root}>
      <h3>我的售后助手</h3>
      <p>从空白开始，让它能解释换货依据、查单、经确认后受理。假如回执丢了，也要找回原申请。</p>
      <div className="act-builder">
        <fieldset className="toggles">
          <legend>选择组件 · 可先试两项</legend>
          {switches.map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={parts.includes(k)}
                onChange={(e) =>
                  update(e.target.checked ? [...parts, k] : parts.filter((p) => p !== k))
                }
              />
              <span>{labels[k]}</span>
            </label>
          ))}
        </fieldset>
        <figure aria-label="助手架构图" className="act-map">
          <figcaption>架构图 · 已选 {parts.length} 项</figcaption>
          {layers.map(([title, keys]) => {
            const chosen = keys.filter((k) => parts.includes(k))
            return (
              <div key={title} className="act-layer" data-on={chosen.length > 0}>
                <span>{title}</span>
                <b key={chosen.join()}>
                  {chosen.map((k) => labels[k].split(' ')[0]).join(' + ') || '未配置'}
                </b>
              </div>
            )
          })}
          <p>按职责分层。服务端始终校验权限，本例由工具入口模拟。</p>
        </figure>
      </div>
      <div className="g-buttons">
        <button type="button" className="act-main" onClick={() => update(parts, true)}>
          运行六项检查
        </button>
        <button type="button" disabled={!parts.length && !tested} onClick={() => update([])}>
          清空搭建
        </button>
      </div>
      <div id="graduation-result" role="status">
        <strong>{tested ? '通过 ' + score + ' / 6' : '待检查 · 修改后请重新运行'}</strong>
        <span>
          {stored === false ? '本机存储不可用，仅保留在当前页面。' : '作品随进度保存在此浏览器。'}
        </span>
      </div>
      {tested && (
        <ol className="act-results">
          {results.map((r) => (
            <li key={r.name} data-pass={r.pass}>
              <b>
                {r.pass ? '✓ 通过' : '待修'} · {r.name}
              </b>
              <p>{r.trace}</p>
              {!r.pass && <p>试试 · {r.hint}</p>}
            </li>
          ))}
        </ol>
      )}
      <p className="fine">
        每项都用独立的虚构订单场景。可直接连接本地函数，也可加 MCP。通过只说明这六个样例符合预期。
      </p>
    </div>
  )
}
