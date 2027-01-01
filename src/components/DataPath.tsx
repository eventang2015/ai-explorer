import { useState, useEffect } from 'react'
import './atlas.css'
const switches = ['读会话', '查单工具', '顾客授权', '通过 MCP', '查有效制度', '模型组织文字']
export default function DataPath({ compact = false }: { compact?: boolean }) {
  const [bits, change] = useState([true, true, true, false, true, true])
  const [step, inspect] = useState(0)
  const [ready, enable] = useState(false)
  useEffect(() => enable(true), [])
  const [memory, tool, allowed, protocol, rag, model] = bits
  const query = '上次那单到哪了？换货要拍什么？'
  const ok = memory && tool && allowed
  const status = ok ? 'AX1234 已签收' : '未核实物流'
  const rule = rag ? 'S10-P@2 要拍机身破损处和外箱面单' : '缺少制度依据'
  const connection = protocol ? '经 MCP 接入' : '直接调用'
  const denied = !memory
    ? '缺单号，请小林补充'
    : !tool
      ? '查单工具已移除'
      : !allowed
        ? '未获授权，停止查询'
        : ''
  const draft = [status, rule].join('。') + '。'
  const rows = [
    ['用户界面', query, '把两个问题交给应用。', query, '没有去查仓库，也没有办理申请。'],
    [
      '本轮材料',
      query,
      memory ? '从小林当前会话找回单号。' : '跳过历史记录。',
      memory ? '追问 + AX1234' : '只有追问',
      '以前提过，不保证这轮也看得到。',
    ],
    [
      '查订单',
      memory ? 'AX1234' : '没有单号',
      ok ? connection + '，核对授权后只读物流。' : denied,
      status,
      ok
        ? '门店收到单号，查询 1 次。没有收到照片要求。'
        : '没有发出查单请求。不能据此声称没有订单。',
    ],
    [
      '找制度',
      '换货要拍什么？',
      rag ? '在本店 S10 的有效制度中查拍照条款。' : '没有检索制度。',
      rule,
      '只查通用要求，不发送个人订单号。',
    ],
    [
      '组织答复',
      query + ' / ' + status + ' / ' + rule,
      model ? '把两份结果交给模型整理。' : '应用按固定格式拼接已有记录。',
      model ? '小林，' + draft : draft,
      model
        ? '这里用预置文字示意模型的工作，仍要核对来源。'
        : '没有运行模型，应用仍可展示查到的记录。',
    ],
  ]
  const trace = (
    <fieldset disabled={!ready}>
      <legend className="sr-only">小林这次请求经过哪些程序</legend>
      <p>「{query}」试着关掉一个部件，点每一步看材料在哪儿变了。浏览器教学模拟，不发送数据。</p>
      <div className="switches">
        {switches.map((s, i) => (
          <label key={s}>
            <input
              type="checkbox"
              checked={bits[i]}
              onChange={() => {
                change(bits.map((v, j) => (i === j ? !v : v)))
                inspect([1, 2, 2, 2, 3, 4][i])
              }}
            />
            {s}
          </label>
        ))}
      </div>
      <div className="stage-row">
        {rows.map(([s], i) => (
          <button key={i} data-hop={i} aria-pressed={step === i} onClick={() => inspect(i)}>
            <small>0{i + 1}</small>
            {s}
          </button>
        ))}
      </div>
      <div className="trace-box" aria-live="polite">
        <b>{rows[step][0]}</b>
        {['接到', '处理', '交出', '边界'].map((x, i) => (
          <p key={x}>
            {x}　{rows[step][i + 1]}
          </p>
        ))}
      </div>
      <p className="symptom" data-flow-reply>
        顾客看到　{rows[4][3]}
      </p>
      <small>
        查单 {Number(ok)} 次　查制度 {Number(rag)} 次　提交 0 次
      </small>
    </fieldset>
  )
  return compact ? (
    <details className="atlas">
      <summary>沿着一次请求看数据流 · 可以拿掉部件</summary>
      {trace}
    </details>
  ) : (
    <div className="atlas pane">{trace}</div>
  )
}
