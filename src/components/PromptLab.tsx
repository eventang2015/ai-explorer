import { useState } from 'react'
import { MiniBench, Facts, Choice } from './MiniBench'
import samples from '../data/primer-replies.json'
import './discovery.css'

const parts = [
  ['任务', '写给小林', '给小林写一条回复，交代申请进度和送达时间。'],
  ['事实', '附上回执', '换货申请 R7，待审批。'],
  ['范围', '只用回执', '只用回执中的事实。'],
  ['缺项', '日期未知就直说', '没有配送信息就说送达时间未知，不猜日期。'],
  ['格式', '分两行', '分成「进度」「送达」两行。'],
  ['示例', '给个样式', '样式示例（不要照抄内容）「进度：…　送达：…」。'],
]
function Playback() {
  const [n, select] = useState(1)
  const [own, edit] = useState('')
  return (
    <>
      <details className="record">
        <summary>看实测 · 两个小模型会照做吗？</summary>
        <p>
          同一份虚构材料，换三种要求。下方是本地 Qwen2.5 Instruct
          的原始回复，每种各跑一次，网页只回放。
        </p>
        <p>{samples.receipt}</p>
        <Choice
          label="接在材料后的一句"
          labels={['只说语气', '限定来源', '把缺项说清']}
          value={n}
          pick={select}
        />
        <p>{samples.requests[n]}</p>
        {samples.samples.map((s) => (
          <div className="proof" key={s.model}>
            <b>{s.model}</b>
            <p>{s.replies[n].text}</p>
          </div>
        ))}
        <p>
          {
            [
              '留意「尽快处理」。这句话听起来友好，可回执给过这项保证吗？',
              '第一个模型竟把申请号当成了日期。说清来源也不能替你核对数字。',
              '一个漏答了送达时间，一个说「不便告知」。没有记录和知道却不能说，意思一样吗？',
            ][n]
          }
        </p>
        <small>
          llama.cpp {samples.samples[0].build} · 温度 0 · 种子 42 · 最多输出 128
          个词元。单次记录不能用来给模型排名。
        </small>
      </details>
      <details className="record">
        <summary>自己换种说法 · 不计分</summary>
        <label>
          试写一条意思相同、措辞不同的要求。文本只留在本页。
          <textarea
            rows={3}
            value={own}
            onChange={(e) => edit(e.target.value)}
            placeholder="例如，单据没提到的时间，请告诉顾客还不能确定。"
          />
        </label>
        {own.trim() && (
          <p>
            交给同伴读一遍。他知道要回复谁、能用哪些事实、遇到缺失的日期该怎么说吗？这里不按关键词判对错。
          </p>
        )}
      </details>
    </>
  )
}

export default function Prompt({ id }: { id: string }) {
  const [picked, set] = useState<number[]>([])
  const [rough, draft] = useState('')
  const [ran, run] = useState(false)
  const [which, choose] = useState(-1)
  const [task, fact, limit, gap, format, example] = parts.map((_, i) => picked.includes(i))
  const missing = [
    !task && '要做什么',
    !fact && '哪张单据',
    !limit && '事实从哪来',
    !gap && '缺日期怎么办',
  ].filter(Boolean)
  const full = !missing.length
  const answer = !task
    ? '收到，我会处理。'
    : !fact
      ? '小林，请提供申请回执。'
      : !limit
        ? '小林，申请 R7 待审批，我们会优先处理。'
        : !gap
          ? '小林，申请 R7 待审批。'
          : format || example
            ? '进度：申请 R7 待审批。\n送达：时间未知。'
            : '小林，换货申请 R7 待审批，送达时间未知。'
  return (
    <MiniBench
      id={id}
      title="给助手一张任务卡"
      task="小林问「新音箱什么时候到？」你手里只有「换货申请 R7，待审批」。先少放一张卡，再补回去试写。"
      pass={!!rough && ran && full && which === 1}
      reset={() => {
        set([])
        draft('')
        run(false)
        choose(-1)
      }}
      extension={<Playback />}
      controls={
        <>
          <div className="prompt-parts">
            {parts.map(([title, name], i) => (
              <button
                type="button"
                key={name}
                aria-label={name}
                aria-pressed={picked.includes(i)}
                onClick={() => {
                  set(picked.includes(i) ? picked.filter((k) => k !== i) : [...picked, i])
                  run(false)
                  choose(-1)
                }}
              >
                <small>
                  {title}
                  {i >= 4 ? ' · 可选' : ''}
                </small>
                {name}
              </button>
            ))}
          </div>
          <div className="g-buttons">
            <button
              type="button"
              onClick={() => {
                if (task && fact && !limit && !gap) draft(answer)
                run(true)
              }}
            >
              试写回复
            </button>
          </div>
        </>
      }
    >
      {rough && full && <p>第一次 · {rough} 哪一项得不到回执支持？</p>}
      <b>助手实际收到的文字</b>
      <p>
        小林问「新音箱什么时候到？」{parts.map((p, i) => (picked.includes(i) ? p[2] : '')).join('')}
      </p>
      <strong style={{ whiteSpace: 'pre-line' }}>
        {ran ? answer : '选卡后试写，看看回复有什么变化。'}
      </strong>
      {ran && (
        <>
          <Facts
            rows={[
              [full ? '核对' : '再说清', '' + (full ? '已说明进度和缺项' : missing.join('、'))],
            ]}
          />
          <p>这里按卡片组合展示一种可能的回复。真实模型也会漏答，展开下方实测看看。</p>
          {!rough && <p>先只选「写给小林」和「附上回执」，试写一次。保留草稿后再补上两条限制。</p>}
          {full && rough && (
            <>
              <Choice
                label="同事改了一稿。哪句超出了回执？"
                labels={['申请 R7 待审批', '明天就到', '送达时间还不清楚']}
                value={which}
                pick={choose}
              />
              {which >= 0 && (
                <p>
                  {which === 1
                    ? '找对了。审批状态推不出送达日期。'
                    : which === 0
                      ? '回执写了编号和审批状态，找找它没给的承诺。'
                      : '承认缺少信息很合理。哪一句反而给出了准确日期？'}
                </p>
              )}
            </>
          )}
        </>
      )}
    </MiniBench>
  )
}
