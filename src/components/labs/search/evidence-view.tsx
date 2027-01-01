import { useState } from 'react'
import { Layout, Forecast, Slider, Stepper } from '../stage1/ui'
import { reference, code, evidence, answer, source, split, version, facts } from './evidence'

const labels = ['无故障', '未入索引', '召回遗漏', '组装遗漏', '引用丢失']
const stages = ['原文切块', '建立索引', '召回候选', '模型输入', '答复与引用']
function Problems({
  options,
  chosen,
  change,
}: {
  options: string[]
  chosen: number
  change: (n: number) => void
}) {
  return (
    <div className="fx-line">
      {options.map((s, i) => (
        <button key={s} onClick={() => change(i)} aria-pressed={i === chosen}>
          {s}
        </button>
      ))}
    </div>
  )
}

export function Trace() {
  const [step, go] = useState(0),
    [fault, inject] = useState(0)
  const r = evidence(fault)
  return (
    <div className="fx-stack">
      <Forecast
        ask="若召回正常，组装时漏了照片条款，增加索引数量有用吗？"
        choices={['有用', '不能修复这一步']}
      />
      <Layout
        controls={
          <>
            <b>门店 A · 音箱 S10</b>
            <span>签收时发现破损，申请换货需要拍什么照片？</span>
            <span className="fx-note">目标原文 · {code(reference.id)}</span>
            <div className="fx-result">{reference.body}</div>
            <b>只加入一个故障</b>
            <Problems options={labels} chosen={fault} change={inject} />
            <Stepper at={step} max={4} go={go} label="下一步" />
          </>
        }
      >
        <b>逐站追踪 · {step + 1} / 5</b>
        {[r.chunks, ...r.stages].slice(0, step + 1).map((list, i) => (
          <div key={i} className="fx-result">
            <div className="fx-line fx-between">
              {i + 1} · {stages[i]}
              <span className={list.length === 3 ? 'fx-alt' : 'fx-warn'}>
                {list.length === 3 ? '含目标' : '缺目标'}
              </span>
            </div>
            {list.map((d) => (
              <details key={d.id}>
                <summary>{d.id}</summary>
                {d.body}
              </details>
            ))}
          </div>
        ))}
        {step === 4 && (
          <div className="fx-result fx-stack" aria-live="polite">
            <b>5 · {stages[4]}</b>
            <span>{r.reply}</span>
            <span>引用 · {r.citation || '无'}</span>
            <span className={r.failure ? 'fx-warn' : 'fx-alt'}>
              {r.failure ? '首次缺失 · ' + stages[r.failure] : '引用已回到目标片段'}
            </span>
          </div>
        )}
      </Layout>
      <span className="fx-note">
        使用三份虚构条款，每份正文作为一块。网页按固定候选和原文关键词组装答复，不请求生成模型。
      </span>
    </div>
  )
}

export function Chunks() {
  const [size, resize] = useState(24),
    [overlap, setOverlap] = useState(0)
  const parts = split(size, overlap)
  const total = parts.reduce((n, p) => n + p.end - p.start + 1, 0)
  return (
    <div className="fx-stack">
      <Forecast ask="默认 24 个码点、不重叠，能在一块里集齐三个片段吗？" choices={['能', '不能']} />
      <div className="fx-result">
        原文 · {Array.from(source).length} 个码点
        <br />
        {source}
      </div>
      <Layout
        controls={
          <>
            <Slider
              label="块长"
              min={12}
              max={44}
              value={size}
              change={(n) => {
                resize(n)
                setOverlap(Math.min(overlap, n - 1))
              }}
            />
            <Slider label="相邻重叠" min={0} max={size - 1} value={overlap} change={setOverlap} />
            <div className="fx-note">
              步长 = {size} − {overlap} = {size - overlap}。缩短块长时会把重叠限制在块长以内。
            </div>
            <div className="fx-result">
              必须同时保留
              <br />
              {facts.join('、')}
            </div>
            <div aria-live="polite">
              <b>
                {parts.length} 块 · 完整 {parts.filter((p) => p.complete).length} 块
              </b>
              <div>
                累计 {total} 个码点，重复 {total - Array.from(source).length} 个。
              </div>
            </div>
          </>
        }
      >
        {parts.map((p, i) => (
          <div key={i} className="fx-result fx-stack">
            <div className="fx-line fx-between">
              <b>
                #{i + 1} · 第 {p.start}–{p.end} 位
              </b>
              <span className={p.complete ? 'fx-alt' : 'fx-note'}>{p.complete ? '完整' : '缺项'}</span>
            </div>
            <div className="fx-meter">
              <div
                className={p.complete ? 'fx-secondary' : ''}
                style={{
                  marginLeft: ((p.start - 1) / Array.from(source).length) * 100 + '%',
                  width: ((p.end - p.start + 1) / Array.from(source).length) * 100 + '%',
                }}
              />
            </div>
            <span>{p.text}</span>
            <div className="fx-line">
              {p.facts.map((ok, j) => (
                <span key={j} className={ok ? 'fx-alt' : 'fx-note'}>
                  {ok ? '✓' : '缺'} {['条件', '机身', '面单'][j]}
                </span>
              ))}
            </div>
          </div>
        ))}
      </Layout>
    </div>
  )
}

export function Missing() {
  const [fault, inject] = useState(0),
    [guess, allow] = useState(false)
  const r = evidence(fault === 0 ? 0 : fault === 1 ? 2 : 3)
  const [, candidates, context] = r.stages
  const ok = !!r.citation
  return (
    <div className="fx-stack">
      <Forecast ask="仅移除输入中的正确条款，前五名召回率会变吗？" choices={['会', '不会']} />
      <Layout
        controls={
          <>
            <b>到货破损 · 换货拍什么？</b>
            <div>唯一参考来源 {code('S10-P')}</div>
            <Problems options={['不移除', '从候选移除', '从输入移除']} chosen={fault} change={inject} />
            <label>
              <input type="checkbox" checked={guess} onChange={(e) => allow(e.currentTarget.checked)} />{' '}
              演示缺资料时强行回答
            </label>
            <span className="fx-note">结果由固定规则模拟。关闭强答可查看缺少证据时的保守处理。</span>
          </>
        }
      >
        {[candidates, context].map((list, i) => (
          <div key={i} className="fx-result fx-stack">
            <b>
              {i === 0 ? '召回候选' : '实际输入'} ·{' '}
              {i === 0
                ? 'Recall@5 = ' + (list.some((d) => d.id === code('S10-P')) ? '1/1' : '0/1')
                : ok
                  ? '含正确条款'
                  : '缺正确条款'}
            </b>
            {list.map((d) => (
              <details key={d.id}>
                <summary>{d.id}</summary>
                {d.body}
              </details>
            ))}
          </div>
        ))}
        <div className="fx-panel" aria-live="polite">
          <b>规则答复</b>
          <div>{ok ? answer : guess ? '只需订单截图。' : r.reply}</div>
          <div>引用 · {r.citation || '无有效引用'}</div>
          <span className={ok ? 'fx-alt' : 'fx-warn'}>
            {['证据完整', '首次缺失 · 召回', '首次缺失 · 输入组装'][fault]}
          </span>
        </div>
      </Layout>
    </div>
  )
}

export function Conflict() {
  const [day, asOf] = useState(15),
    [start, since] = useState(15),
    [until, expire] = useState(15),
    [unknown, missing] = useState(false)
  const { conflict, status, chosen } = version(day, start, until, unknown)
  const policies = ['到货破损换货仅需机身破损处照片。', reference.body]
  return (
    <div className="fx-stack">
      <Forecast
        ask="旧版 15 日失效，新版 15 日生效，15 日当天引用哪版？"
        choices={['旧版', '新版', '都不引用']}
      />
      <Layout
        controls={
          <>
            <b>门店 A · 2026 年 6 月演练日历</b>
            <Slider label="受理日" min={1} max={30} value={day} change={asOf} unit=" 日" />
            <Slider label="旧版失效日" min={2} max={30} value={until} change={expire} unit=" 日" />
            <Slider label="新版生效日" min={1} max={30} value={start} change={since} unit=" 日" />
            <label>
              <input
                type="checkbox"
                checked={unknown}
                onChange={(e) => missing(e.currentTarget.checked)}
              />{' '}
              新版生效日缺失
            </label>
            <span className="fx-note">失效日当天不再适用。演练假设两份文件均无额外优先级条款。</span>
          </>
        }
      >
        {policies.map((text, i) => (
          <div className="fx-result fx-stack" key={i}>
            <div className="fx-line fx-between">
              <b>{i === 0 ? '旧版 · v1' : '新版 · v2'}</b>
              <span className={status[i] && !(i === 1 && unknown) ? 'fx-alt' : 'fx-note'}>
                {i === 1 && unknown ? '待核实' : status[i] ? '有效' : '不适用'}
              </span>
            </div>
            <div
              style={{ height: 17, display: 'flex', gap: 1, position: 'relative' }}
              aria-hidden="true"
            >
              {Array.from({ length: 30 }, (_, j) => (
                <div
                  key={j}
                  style={{
                    flex: 1,
                    background: (i === 0 ? j + 1 < until : !unknown && j + 1 >= start)
                      ? 'var(--fx-alt)'
                      : 'var(--fx-line)',
                    outline: j + 1 === day ? '2px solid var(--fx-ink)' : 'none',
                  }}
                />
              ))}
            </div>
            <span className="fx-note">
              {i === 0
                ? '到 ' + (until - 1) + ' 日为止'
                : unknown
                  ? '生效日未知'
                  : '从 ' + start + ' 日开始'}
            </span>
            {text}
          </div>
        ))}
        <div className="fx-panel" aria-live="polite">
          {conflict ? (
            <b className="fx-warn">
              {unknown ? '日期缺失' : status[0] ? '两版同时有效' : '两版均不适用'} ·
              停止作答，请人工核对。
            </b>
          ) : (
            <>
              <b>引用 A/S10-P@{chosen}#1</b>
              <div>{policies[chosen - 1]}</div>
            </>
          )}
        </div>
      </Layout>
    </div>
  )
}
