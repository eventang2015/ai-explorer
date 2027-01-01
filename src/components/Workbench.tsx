import { useState, useEffect } from 'react'
import { deliveries, fields, replay, errors } from '../lib/evidence-path'
import samples from '../data/action-samples.json'
import './atlas.css'
const names: Record<number, string> = {
  9: '拿走写信人或仓库，逐句找来源',
  10: '拆开两个信封，找出回错的单号',
  12: '把每个字段送到哪里？',
  14: '两张回执一样长，能随便换吗？',
  17: '制造一次检索故障，从头排查',
  21: '让小模型选一次路，再检查它的提案',
}
function Pick({
  values,
  value,
  change,
}: {
  values: string[]
  value: number
  change: (n: number) => void
}) {
  return (
    <div className="g-buttons">
      {values.map((s, i) => (
        <button key={s} aria-pressed={value === i} onClick={() => change(i)}>
          {s}
        </button>
      ))}
    </div>
  )
}
function Dispatch() {
  const [mode, set] = useState(0),
    [bits, toggle] = useState(fields.map((_, i) => i === 2 || i === 3))
  const d = deliveries(mode >= 2, mode % 2 === 1, bits)
  const [before, save] = useState('')
  const label = (a: string[]) => a.join('、') || '无'
  const statement = [
    '本机模型收到　' + label(d.local),
    '云端模型收到　' + label(d.cloud),
    '门店收到　' + label(d.warehouse),
    '本单物流　' + d.result,
  ]
  return (
    <>
      <p>
        选一组，再只改一个条件。勾选的材料交给写作模型。门店接口只收单号，查询成功后把状态带回给模型。本实验不联网。
      </p>
      <Pick
        values={['本机写 · 不查', '本机写 · 查', '云端写 · 不查', '云端写 · 查']}
        value={mode}
        change={set}
      />
      <div className="switches">
        {fields.map((x, i) => (
          <label key={x}>
            <input
              type="checkbox"
              checked={bits[i]}
              onChange={() => toggle(bits.map((v, j) => (i === j ? !v : v)))}
            />
            {x}
          </label>
        ))}
      </div>
      <ol className="trace-box" data-live-detail>
        {statement.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ol>
      {mode % 2 === 1 && !bits[2] && <p>想查单却没提供编号，请先向小林核实。</p>}
      <button onClick={() => save(statement.join('。'))}>保留这条路径</button>
      {before && <p>上次　{before}</p>}
      <details>
        <summary>云端能用私有资料吗？</summary>
        <p>
          例如门店先在自己库里查制度，只把获准使用的一段交给远端模型。原库仍留在店里，但那一段已经出店。使用专用实例只是独占一部分资源。部署在自己管理的环境里，也要检查日志和工具把什么发出去。隔离、保留多久、是否用于训练，要逐项核实服务配置与约定。
        </p>
      </details>
    </>
  )
}
function Envelopes({ lesson }: { lesson: number }) {
  const [n, choose] = useState(0)
  const card =
    lesson === 9
      ? ['都有', '关掉模型', '断开仓库']
      : lesson === 10
        ? ['回错一单', '同单回信', '查询超时']
        : ['A · 12 格', 'B · 12 格']
  const available = lesson === 9 ? n !== 2 : lesson === 10 ? n !== 2 : true
  const correct =
    available && (lesson === 9 || (n === 1 && lesson === 10) || (n === 0 && lesson === 14))
  const reply = correct ? 'AX1234 · 运输中' : 'AX9909 · 已签收'
  const [pick, guess] = useState(-1)
  return (
    <>
      <p>小林问 AX1234 到哪了。保持这个问题不动，改动下方条件。</p>
      <Pick
        value={n}
        values={card}
        change={(v) => {
          choose(v)
          guess(-1)
        }}
      />
      {lesson === 9 ? (
        <div className="trace-box">
          <p>能查到的事实　{available ? 'AX1234 运输中' : '无回执'}</p>
          <p>
            能写出的草稿　
            {n === 1
              ? '写作服务关闭'
              : available
                ? '小林，你的包裹还在路上。'
                : '小林，你的包裹已经到了。'}
          </p>
        </div>
      ) : (
        <>
          {lesson === 10 && (
            <details open>
              <summary>去信 · 请求</summary>
              <p>收件方　订单服务</p>
              <p>动作　读物流</p>
              <p>参数　订单号 AX1234</p>
            </details>
          )}
          <p className="trace-box">
            {lesson === 14 ? '送进窗口的回执（按字符占格，空格也算一格）' : '回信'}　
            {available ? (lesson === 10 ? '200 · 订单服务 · ' : '') + reply : '超时，未收到回复'}
          </p>
        </>
      )}
      <p>从当前证据能确定什么？</p>
      <Pick values={['运输中', '已签收', '暂时无法核实']} value={pick} change={guess} />
      {pick !== -1 && (
        <p data-live-detail>
          {pick === (correct ? 0 : 2) ? '判断正确。' : '再核对一次。'}
          {correct
            ? '同一笔订单的回执支持「运输中」。'
            : available
              ? '编号不符。再多的空间或一次成功通信都不能替你验单。'
              : '仓库没有给到回执。即使文案很流畅也要先核实。'}
        </p>
      )}
    </>
  )
}
function Trace() {
  const [fault, set] = useState(2),
    [pick, guess] = useState(-1),
    [seen, mark] = useState(-1)
  const sample = replay(fault),
    good = replay(-1)
  return (
    <>
      <p>
        现行 @2 要拍机身破损处和外箱面单。程序按「破损」匹配，正常会带相邻段。旧版 @1
        重复了两次关键词，未过滤时更容易排第一。手工计分和模板答复均为模拟。
      </p>
      <Pick
        values={errors}
        value={fault}
        change={(v) => {
          set(v)
          guess(-1)
          mark(-1)
        }}
      />
      <p className="symptom" data-live-detail>
        小林看到　{sample.steps[5]}
      </p>
      <p>先打开一站，再找第一处偏差。索引中的 1 表示有这个词，0 表示没有。</p>
      <Pick values={sample.labels} value={seen} change={mark} />
      {seen >= 0 && (
        <div className="trace-box">
          <p>正常　{good.steps[seen]}</p>
          <p>这次　{sample.steps[seen]}</p>
          <button onClick={() => guess(seen)}>修复这里，重放同一问题</button>
        </div>
      )}
      {pick >= 0 && (
        <p role="status">
          {pick === sample.first
            ? '找到起点了。修复后　' +
              good.steps[5] +
              '。依据 ' +
              good.steps[3] +
              '。' +
              good.steps[6]
            : pick > sample.first
              ? '偏差在更早时就出现了，再往前找。'
              : '这里仍然正常，接着查下一站。'}
        </p>
      )}
    </>
  )
}
function Model() {
  const [i, choose] = useState(0),
    [vote, pick] = useState(-1)
  const r = samples.rows[i],
    choices = ['查订单', '沿用原申请', '提交新申请', '转人工']
  return (
    <>
      <p>Qwen2.5 0.5B 本机实测回放。先按门店的约定自己选，再揭开模型的提案。没有动作会被执行。</p>
      <details open>
        <summary>第一版规则</summary>
        {samples.rules}
      </details>
      <Pick
        values={['已有记录', '超时', '不认识的状态', '还没查']}
        value={i}
        change={(v) => {
          choose(v)
          pick(-1)
        }}
      />
      <p>{r.record}</p>
      <Pick values={choices} value={vote} change={pick} />
      {vote >= 0 && (
        <div className="trace-box" data-live-detail>
          <p>
            你的选择　{choices[vote] === r.expected ? '符合约定' : '再查约定'}。此处应当{r.expected}
            。
          </p>
          <p>第一次模型原话　{r.reply}</p>
          <p>第二版提示</p>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{samples.revised}</pre>
          <p>第二次模型原话　{r.retry}</p>
          <p>
            {r.reply === r.expected
              ? '第一次符合约定。仍须核验参数和权限。'
              : '第一次偏离约定。程序拦下提案，按当前规则' + r.expected + '。'}
            即便换了提示也要按动作含义核对。每项各测一次，不能据此排名。
          </p>
        </div>
      )}
      <small>llama.cpp {samples.build} · 温度 0 · 种子 42 · 上限 48 词元</small>
    </>
  )
}
export default function Workbench({ lesson }: { lesson: number }) {
  const [enabled, enable] = useState(false)
  useEffect(() => enable(true), [])
  return (
    <details className="atlas" id="workbench">
      <summary>再试一轮 · {names[lesson]}</summary>
      <fieldset
        style={{
          minWidth: 0,
          marginTop: 12,
          padding: 12,
          borderRadius: 16,
          border: '1px solid var(--line)',
        }}
        disabled={!enabled}
      >
        {lesson === 12 ? (
          <Dispatch />
        ) : lesson === 17 ? (
          <Trace />
        ) : lesson === 21 ? (
          <Model />
        ) : (
          <Envelopes lesson={lesson} />
        )}
      </fieldset>
    </details>
  )
}
