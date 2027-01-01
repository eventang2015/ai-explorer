import { useEffect, useState } from 'react'
import './intro.css'
import { ArrowDown, ArrowUp, Plus, X, Play, Pause } from 'lucide-react'
import { Highlight, FeatureKeys } from '../Hero'
import { fields, bits, tickets, training, match, predict, labels, type Ticket } from '../../lib/vote'
export function Rules() {
  const first = '我刚收到的音箱摔坏了，想换一个。'
  const [text, input] = useState(first)
  const [rules, set] = useState<Ticket[]>([
    { text: '换', label: '换货' },
    { text: '退款', label: '退款' },
  ])
  const [guess, choose] = useState('')
  const [prior, remember] = useState<string[]>([])
  const [batch, show] = useState(false)
  const change = (newRules: Ticket[]) => {
    choose('')
    remember(tickets.map((t) => match(t.text, rules).label))
    set(newRules)
  }
  const move = (i: number, j: number) => {
    let a = [...rules]
    ;[a[i], a[j]] = [a[j], a[i]]
    change(a)
  }
  const result = match(text, rules)
  const expected = text === first ? '换货' : tickets.find((t) => t.text === text)?.label
  return (
    <div className="pad stack">
      <label>
        用户消息
        <input
          className="field"
          value={text}
          onChange={(e) => {
            input(e.target.value)
            choose('')
          }}
        />
      </label>
      <div className="row">
        {['换货', '退款', '改口 A', '同义表达', '补发', '改口 B'].map((x, i) => (
          <button
            className="chip"
            key={x}
            onClick={() => {
              input(tickets[i].text)
              choose('')
            }}
          >
            {x}
          </button>
        ))}
      </div>
      <strong>按顺序匹配，命中后立即返回</strong>
      {rules.map((r, i) => (
        <div className="row rule" key={i}>
          <b>{i + 1}</b>
          <input
            aria-label={'关键词' + (i + 1)}
            className="field"
            value={r.text}
            onChange={(e) => change(rules.map((v, j) => (i === j ? { ...r, text: e.target.value } : v)))}
          />
          <select
            className="field"
            aria-label={'输出' + (i + 1)}
            value={r.label}
            onChange={(e) =>
              change(rules.map((v, j) => (i === j ? { ...r, label: e.target.value } : v)))
            }
          >
            {labels.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          <button disabled={!i} aria-label="上移" onClick={() => move(i, i - 1)}>
            <ArrowUp size={18} />
          </button>
          <button disabled={i + 1 === rules.length} aria-label="下移" onClick={() => move(i, i + 1)}>
            <ArrowDown size={18} />
          </button>
          <button aria-label="删除规则" onClick={() => change(rules.filter((_, j) => i !== j))}>
            <X size={16} />
          </button>
          {guess && (
            <small>
              {result.index === i
                ? '命中'
                : result.index !== -1 && result.index < i
                  ? '未执行'
                  : '未命中'}
            </small>
          )}
        </div>
      ))}
      <div className="row">
        <button className="chip" onClick={() => change([...rules, { text: '不想换', label: '退款' }])}>
          <Plus size={16} />
          添加规则
        </button>
        <small>未命中则转人工</small>
      </div>
      <div className="row">
        点一个预测，立即运行分类
        {[...labels, '人工处理'].map((l) => (
          <button key={l} className="chip" aria-pressed={guess === l} onClick={() => choose(l)}>
            {l}
          </button>
        ))}
      </div>
      {guess && (
        <div className="summary" aria-live="polite">
          你的预测　{guess}　·　程序返回　{result.label}　
          {expected ? '·　用户想要' + expected : '·　未提供参考标签'}
        </div>
      )}
      <button className="btn primary" onClick={() => show(!batch)}>
        {batch ? '收起结果' : '批量测试 6 条工单'}
      </button>
      {batch && (
        <div>
          <b>正确 {tickets.filter((t) => match(t.text, rules).label === t.label).length} / 6</b>
          {tickets.map((t, i) => (
            <div className="batch-item" key={i}>
              {t.text}　{prior[i] && prior[i] !== match(t.text, rules).label ? prior[i] + ' → ' : ''}
              {match(t.text, rules).label}　
              {match(t.text, rules).label === t.label ? '✓' : '应为' + t.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
function Toggles({ selected, onChange }: { selected: string[]; onChange: (f: string[]) => void }) {
  return (
    <div className="row switches">
      选择特征
      {fields.map((word) => (
        <label key={word}>
          <input
            type="checkbox"
            checked={selected.includes(word)}
            onChange={() => onChange(fields.filter((f) => selected.includes(f) !== (f === word)))}
          />
          {word}
        </label>
      ))}
    </div>
  )
}
export function Compare() {
  const [features, set] = useState(fields.slice(0, 2))
  const [samples, edit] = useState([tickets[2].text, tickets[5].text])
  const [hide, mask] = useState(false)
  const numbers = samples.map((t) => bits(t, features))
  const idx = features.findIndex((_, j) => numbers[0][j] !== numbers[1][j])
  return (
    <div className="pad stack">
      <div className="dots">
        {samples.map((sample, i) => (
          <div className="comparison" key={i}>
            <span>{i ? 'B' : 'A'}</span>
            <label>
              {hide ? (
                '原文已隐藏'
              ) : (
                <>
                  <span>
                    <Highlight text={sample} />
                  </span>
                  <input
                    className="field"
                    aria-label={'消息' + (i ? 'B' : 'A')}
                    value={sample}
                    onChange={(e) => edit(samples.map((v, j) => (j === i ? e.target.value : v)))}
                  />
                </>
              )}
            </label>
            <b>→</b>
            <div className="numbers">
              [{' '}
              {numbers[i].map((n, j) => (
                <span
                  key={j}
                  title={features[j]}
                  className={features[j] === '换' ? 'purple' : features[j] === '退款' ? 'mint' : 'extra'}
                >
                  {n}
                </span>
              ))}{' '}
              ]
            </div>
          </div>
        ))}
      </div>
      <Toggles selected={features} onChange={set} />
      <button
        className="chip"
        onClick={() => {
          set(fields.slice(0, 2))
          edit([tickets[2].text, tickets[5].text])
          mask(false)
        }}
      >
        恢复两列和原句
      </button>
      <div className="summary flex justify-between gap-3" aria-live="polite">
        <b>
          {!features.length
            ? '没有保留任何信息'
            : idx === -1
              ? '两句话的向量相同。'
              : '第 ' + (idx + 1) + ' 位不同 · ' + features[idx]}
        </b>
        <button onClick={() => mask(!hide)}>{hide ? '查看原文' : '只看数字'}</button>
      </div>
    </div>
  )
}
export function Vote({ expanded }: { expanded: boolean }) {
  const [samples, set] = useState(training.slice(0, 5))
  const [feat, select] = useState(fields.slice(0, 2))
  const [model, train] = useState({ samples, feat })
  const [q, ask] = useState(tickets[2].text)
  const [editing, open] = useState(false)
  const [step, go] = useState(1)
  const [playing, play] = useState(false)
  const [speed, rate] = useState(1)
  const [panel, showPanel] = useState('实验')
  function switchTo(name: string) {
    if (name !== '实验') play(false)
    showPanel(name)
  }
  const [last, remember] = useState<typeof model>()
  const stages = ['准备样本', '提取特征', '统计票数', '预测结果']
  const dirty = feat !== model.feat || samples !== model.samples
  const view = predict(q, model.samples, model.feat)
  const [at, seek] = useState(0)
  const [guess, forecast] = useState('')
  const pauseAtFour = step === 1 && at === 4 && model.samples.length > 4
  const restart = () => {
    forecast('')
    go(1)
    seek(0)
    play(true)
  }
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      if (step === 1 && at < model.samples.length) {
        seek(at + 1)
        if (at === 3 && model.samples.length > 4) play(false)
      } else if (step < 4) go(step + 1)
      else play(false)
    }, 900 / speed)
    return () => clearTimeout(timer)
  }, [playing, speed, step, at, model])
  const retrain = () => {
    showPanel('实验')
    forecast('')
    remember(step === 4 ? model : undefined)
    train({ samples, feat })
    go(4)
    seek(samples.length)
    open(false)
    play(false)
  }
  const progress = predict(q, model.samples.slice(0, at), model.feat)
  const stepTo = (target: number) => {
    play(false)
    go(target)
    if (target === 1) forecast('')
    seek(target === 1 ? 0 : model.samples.length)
  }
  const reading = step === 1
  const tally = reading ? progress : view
  const fifth = model.samples[4]
  const actual =
    fifth && bits(fifth.text, model.feat).join(', ') === view.vector ? fifth.label : '都不变'
  function question(text: string) {
    ask(text)
    forecast('')
    showPanel('实验')
  }
  const answers = [tickets[2].text, tickets[5].text, '别给我换了，麻烦退款。']
  return (
    <div className="vote" data-panel={panel}>
      <div className="switch-panel" role="group" aria-label="实验分区">
        {['任务', '实验', '参数', '原理'].map((name) => (
          <button type="button" aria-pressed={panel === name} key={name} onClick={() => switchTo(name)}>
            {name}
          </button>
        ))}
      </div>
      <aside className="task-pane">
        <b>实验任务</b>
        <div className="steps">
          {stages.map((stage, i) => (
            <button
              key={stage}
              aria-current={step === i + 1 ? 'step' : undefined}
              onClick={() => {
                stepTo(i + 1)
                showPanel('实验')
              }}
            >
              {step > i + 1 ? '✓' : i + 1}　{stage}
            </button>
          ))}
        </div>
        <b>待测工单</b>
        {answers.map((t, i) => (
          <button
            key={i}
            aria-pressed={q === t}
            className="case"
            onClick={() => {
              question(t)
            }}
          >
            {'ABC'[i]}　{t}
          </button>
        ))}
        {last && <small>上版预测　{predict(q, last.samples, last.feat).label}</small>}
      </aside>
      <section className="workbench dots" aria-live="polite">
        <input
          className="field"
          value={q}
          aria-label="待测消息"
          onChange={(e) => question(e.target.value)}
        />
        {dirty && <div role="status">数据已改，待重新训练。当前展示上次结果。</div>}
        {reading ? (
          <div className="stack vote-read">
            <b>
              已读取 {at} / {model.samples.length} 条 · 只统计与待测工单同组的票
            </b>
            <input
              aria-label="训练样本进度"
              type="range"
              min={0}
              max={model.samples.length}
              value={at}
              onChange={(e) => {
                seek(+e.target.value)
                forecast('')
                play(false)
              }}
            />
            <div className="vote-sample">
              {at ? (
                <>
                  <b>
                    {String(at).padStart(2, '0')}　{model.samples[at - 1].text}
                  </b>
                  <span>
                    标签 · {model.samples[at - 1].label}　[
                    {bits(model.samples[at - 1].text, model.feat).join(', ')}]
                  </span>
                </>
              ) : (
                <span>点「开始训练」，读到第四条时会自动停下。</span>
              )}
            </div>
            {pauseAtFour && (
              <div className="stack">
                <span>
                  下一条 · {fifth.text}（{fifth.label}）
                </span>
                <b>哪根柱子会变长？选一次，读入第 05 条。</b>
                <div className="row">
                  {[...labels, '都不变'].map((l) => (
                    <button
                      className="chip"
                      key={l}
                      onClick={() => {
                        forecast(l)
                        seek(5)
                        play(false)
                      }}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {at >= 5 && guess && (
              <span>
                你猜「{guess}」 · {guess === actual ? '猜对了。' : '再对比两个向量。'}
                {actual === '都不变'
                  ? '第 05 条属于别组，两列都不变。'
                  : '第 05 条同组，' + actual + '加一票。'}
              </span>
            )}
          </div>
        ) : model.feat.join() === '换,退款' ? (
          <FeatureKeys text={q} />
        ) : (
          <div className="stack">
            {model.feat.map((f) => (
              <span key={f}>
                {f}　→　{Number(q.includes(f))}
              </span>
            ))}
            <b>特征向量　[{view.vector}]</b>
          </div>
        )}
        {(reading || step >= 3) && (
          <>
            <ArrowDown />
            <div className="tally">
              <strong>
                当前组 [{view.vector}] · 匹配到 {tally.group.length} 条样本
              </strong>
              {labels.map((name, i) => (
                <div key={name} className="votes">
                  {name}
                  <div>
                    <i style={{ width: (100 * tally.counts[i]) / model.samples.length + '%' }} />
                  </div>
                  {tally.counts[i]} 票
                </div>
              ))}
              <details>
                <summary>查看匹配依据</summary>
                {tally.group.map((t, i) => (
                  <div key={i}>
                    {t.text} → {t.label}
                  </div>
                ))}
              </details>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <ArrowDown />
            <div className="prediction">预测结果　{view.label}</div>
            {view.reason && <small>{view.reason}</small>}
          </>
        )}
        {step !== 4 && (
          <div className="row vote-play">
            <button
              className="btn primary"
              onClick={() => {
                if (step === 1 && !at && !playing) restart()
                else play(!playing)
              }}
            >
              {playing ? <Pause size={16} /> : <Play size={16} />}
              {playing ? '暂停' : step === 1 && !at ? '开始训练' : '继续播放'}
            </button>
            {reading && (
              <button
                className="chip"
                disabled={at === model.samples.length}
                onClick={() => {
                  seek(at + 1)
                  play(false)
                }}
              >
                读一条
              </button>
            )}
            <button className="chip" onClick={() => stepTo(4)}>
              跳到结果
            </button>
          </div>
        )}
      </section>
      <aside className="config">
        <b>参数与数据</b>
        <Toggles selected={feat} onChange={select} />
        <span>
          样本数　{samples.length}　·　{feat.length} 维
        </span>
        <span>已读样本的分组　{tally.groups}</span>
        {dirty && <small role="status">数据已改，待重新训练。</small>}
        <button className="btn" onClick={() => open(!editing)}>
          {editing ? '收起样本' : '查看样本'}
        </button>
        {editing && (
          <div className="stack">
            {samples.map((s, i) => (
              <div key={i}>
                <input
                  className="field"
                  value={s.text}
                  aria-label={'训练样本' + (i + 1)}
                  onChange={(e) =>
                    set(samples.map((v, j) => (j === i ? { ...v, text: e.target.value } : v)))
                  }
                />
                <div className="row">
                  <select
                    aria-label="人工标签"
                    className="field"
                    value={s.label}
                    onChange={(e) =>
                      set(samples.map((v, j) => (j === i ? { ...v, label: e.target.value } : v)))
                    }
                  >
                    {labels.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                  <button aria-label="删除样本" onClick={() => set(samples.filter((_, j) => i !== j))}>
                    <X />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <button
          className="chip"
          onClick={() => {
            set([...samples, training[samples.length] ?? { text: '', label: '换货' }])
            open(true)
          }}
        >
          <Plus size={15} />
          添加样本
        </button>
        <button
          className="btn primary"
          disabled={!feat.length || !samples.length || samples.some((s) => !s.text.trim())}
          onClick={retrain}
        >
          重新训练
        </button>
      </aside>
      <div className="controls row">
        <button className="chip" disabled={step === 1} onClick={() => stepTo(step - 1)}>
          上一步
        </button>
        <button className="btn primary" onClick={restart}>
          <Play size={16} />
          重播
        </button>
        <button className="chip" disabled={step === 4} onClick={() => stepTo(step + 1)}>
          下一步
        </button>
        <select className="chip" value={speed} onChange={(e) => rate(+e.target.value)} aria-label="速度">
          {[0.5, 1, 2].map((n) => (
            <option key={n} value={n}>
              {n}×
            </option>
          ))}
        </select>
        <span>{step} / 4</span>
        {expanded && <small>更换工单后，对照匹配分组和票数。</small>}
      </div>
      <details className="vote-theory" open={panel === '原理' ? true : undefined}>
        <summary>分组投票是怎样算的？</summary>
        <ol>
          <li>
            逐项检查是否包含「{model.feat.join('」「')}」。当前工单的向量是 [{view.vector}]。
          </li>
          <li>本轮共 {model.samples.length} 条样本。只有向量每一位都相同的样本参与本组投票。</li>
          <li>
            换货 {tally.counts[0]} 票，退款 {tally.counts[1]} 票。
            {step === 4 ? '最终输出「' + view.label + '」。' : '票多的一方胜出，平票或无样本则转人工。'}
          </li>
        </ol>
        <p>这些票反映组内样本分布。即使全票同意，也不能证明已经得到用户授权。</p>
        {last && (
          <p>
            同一条工单在上版输出「{predict(q, last.samples, last.feat).label}
            」。比较两版时，先检查特征和分组有没有变化。
          </p>
        )}
      </details>
    </div>
  )
}
