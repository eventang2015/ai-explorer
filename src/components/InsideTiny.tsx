import { useEffect, useMemo, useState } from 'react'
import { Choice, Trail } from './MiniBench'
import {
  examples,
  fitTiny,
  readTiny,
  starter,
  validSnapshot,
  fitCards,
  type Snapshot,
} from './InsideTinyModel'
import { percent } from './inside-probability'
import './InsideTiny.css'

const key = 'ae-tiny-bigram-v1'
const cut = (n: number) => +n.toFixed(3)
const prefixes = [
  ['换货', '申请'],
  ['换货', '申请', '已经'],
  ['取消', '申请'],
  ['换货', '进度'],
]

export function Tiny() {
  const [data, setData] = useState<Snapshot>({ counts: starter, epochs: 0 })
  const [ready, enable] = useState(false)
  const [frozen, freeze] = useState(false)
  const [cache, remember] = useState('只在本标签页保存冻结的训练设置。')
  const [line, choose] = useState(0)
  const [index, select] = useState(0)
  const [tail, append] = useState<string[]>([])
  const [temp, adjust] = useState(1)
  const [method, pick] = useState(0)
  const [ticket, setTicket] = useState(85)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(key)
      if (raw) {
        const data: unknown = JSON.parse(raw)
        if (validSnapshot(data)) {
          setData(data)
          freeze(true)
          remember('已载入同一标签页的冻结版本，按保存的样本和步数还原权重。')
        } else remember('旧记录无效，使用初始样本。')
      }
    } catch {
      remember('读不到冻结记录，仍可在本页训练。')
    }
    enable(true)
  }, [])
  const { counts, epochs } = data
  const total = counts.reduce((a, b) => a + b, 0)
  const model = useMemo(() => fitTiny(data), [data])
  const trainingKey = ['申请', '已经', '需要'][line]
  const trail = [...prefixes[index], ...tail]
  const done = trail.at(-1) === '停止'
  const context = frozen ? trail.at(done ? -2 : -1)! : trainingKey
  const row = readTiny(model, context, frozen ? temp : 1, frozen && method ? ticket / 100 : null)
  const top = row?.names[row.p.indexOf(Math.max(...row.p))]
  function changeModel(next: number[]) {
    setData({ counts: next, epochs: 0 })
    freeze(false)
    append([])
    select(0)
    choose(0)
    adjust(1)
    pick(0)
    setTicket(85)
    try {
      sessionStorage.removeItem(key)
      remember('重新训练后再冻结，才会把设置带到下一讲。')
    } catch {
      remember('当前浏览器不能清理保存的设置，请在本页继续。')
    }
  }
  function keep() {
    freeze(true)
    append([])
    select(line === 1 ? 1 : 0)
    try {
      sessionStorage.setItem(key, JSON.stringify(data))
      remember('已冻结。本标签页进入第 4、6 或 7 讲时可继续用这张表。')
    } catch {
      remember('权重已冻结，但无法跨页保存。可以留在这里完成生成。')
    }
  }
  return (
    <details className="in-depth micro-train">
      <summary>连续实验 · 训练一个微型语言模型，再让它续写</summary>
      <fieldset disabled={!ready}>
        <p>
          把旧回复拆成相邻两片。看见「已经」，下一片更常是「提交」还是「撤销」？改动训练次数，看同一句前文如何改写结尾。这里会实际计算新参数。
        </p>
        <div className="inside-grid">
          <div>
            <b>1　训练材料 · {total} 条</b>
            {examples.map((words, i) => (
              <label key={i} className="micro-sample">
                <span>{words.join('')}</span>
                <select
                  disabled={frozen}
                  aria-label={words.join('') + '的样本数'}
                  value={counts[i]}
                  onChange={(e) =>
                    changeModel(counts.map((n, j) => (j === i ? Number(e.target.value) : n)))
                  }
                >
                  {Array.from({ length: 10 }, (_, n) => (
                    <option value={n} key={n}>
                      {n} 条
                    </option>
                  ))}
                </select>
              </label>
            ))}
            {!frozen ? (
              <>
                <small>调成 0 就移除这类样本。修改材料会从零开始。</small>
                <Choice
                  label="观察哪个词后面的候选？"
                  labels={['申请', '已经', '需要']}
                  value={line}
                  pick={choose}
                />
                <div className="g-buttons">
                  {[1, 20].map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={epochs === 100 || !total}
                      onClick={() => setData({ ...data, epochs: Math.min(100, epochs + n) })}
                    >
                      学习 {n} 步
                    </button>
                  ))}
                  <button className="mini-primary" type="button" disabled={!epochs} onClick={keep}>
                    冻结并续写
                  </button>
                </div>
                <p>
                  先看两项得分从 0
                  出发。每步都比较模型给出的概率和样本中各候选出现的比例，低估的加分，高估的减分。最多练
                  100 步。
                </p>
              </>
            ) : (
              <>
                <Choice
                  label="2　给冻结模型一个开头"
                  labels={prefixes.map((p) => p.join(''))}
                  value={index}
                  pick={(i) => {
                    select(i)
                    append([])
                  }}
                />
                <Choice
                  label="怎样选下一片？"
                  labels={['取高分', '按位置抽签']}
                  value={method}
                  pick={(i) => {
                    pick(i)
                    append([])
                  }}
                />
                {method === 1 && (
                  <>
                    <label className="inside-slider">
                      温度 · {temp}
                      <input
                        type="range"
                        min={0.2}
                        max={2}
                        step={0.1}
                        value={temp}
                        aria-label="微型模型温度"
                        onChange={(e) => {
                          adjust(e.target.valueAsNumber)
                          append([])
                        }}
                      />
                    </label>
                    <label className="inside-slider">
                      签的位置 · {ticket}%
                      <input
                        type="range"
                        min={0}
                        max={99}
                        value={ticket}
                        aria-label="签的位置"
                        onChange={(e) => {
                          setTicket(e.target.valueAsNumber)
                          append([])
                        }}
                      />
                    </label>
                    <p>
                      这里每步都用同一个签位，方便复算。签位小于第一项的概率，就选第一项。调温度或签位后，从原开头重试。
                    </p>
                  </>
                )}
                <div className="g-buttons">
                  <button
                    type="button"
                    className="mini-primary"
                    disabled={done || !row}
                    onClick={() => {
                      if (row) append([...tail, row.next])
                    }}
                  >
                    接一片
                  </button>
                  <button
                    type="button"
                    disabled={!tail.length}
                    onClick={() => append(tail.slice(0, -1))}
                  >
                    撤回一片
                  </button>
                  <button type="button" onClick={() => changeModel(counts)}>
                    解冻重练
                  </button>
                </div>
              </>
            )}
            <div className="g-buttons">
              <button type="button" onClick={() => changeModel(starter)}>
                清除冻结版本
              </button>
            </div>
            <small>{cache}</small>
          </div>
          <div className="inside-note" role="status">
            <b data-live-detail>
              {frozen ? '已冻结' : '训练 ' + epochs + ' 步'} ·{' '}
              {done
                ? '停止'
                : row
                  ? '「' + context + '」后' + (row.p[0] === row.p[1] ? '两项打平' : '领先 ' + top)
                  : '没见过这个前文'}
            </b>
            {frozen && (
              <>
                <Trail items={trail} />
                <b>续写结果 · {trail.filter((v) => v !== '停止').join('')}</b>
              </>
            )}
            {row ? (
              <>
                <div className="micro-scores">
                  {row.names.map((name, i) => (
                    <div key={name}>
                      <b>{name}</b>
                      <span>{row.counts[i]} 条</span>
                      <span>得分 {cut(row.logits[i])}</span>
                      <span>{row.names.length === 1 ? '唯一候选' : percent(row.p[i])}</span>
                    </div>
                  ))}
                </div>
                <p>
                  {!frozen
                    ? '这一行的训练损失 ' +
                      cut(row.loss) +
                      '。损失越小，模型给实际出现的词分到的概率通常越高。'
                    : done
                      ? '停止标记只叫停生成，不写进句子。'
                      : '按本次选法，将接上「' + row.next + '」。冻结后不会把这次提问加入训练。'}
                </p>
                {row.names.length === 1 ? (
                  <p>这一步只开放一个候选，按演示规则直接选它。</p>
                ) : (
                  <p>
                    第一项的样本份额是 {row.counts[0]} / {row.counts[0] + row.counts[1]}。
                    {frozen
                      ? '温度会改变概率，不会改写学到的得分。'
                      : '比例相同时两项打平，按顺序先选第一项。'}
                  </p>
                )}
              </>
            ) : (
              <p>
                {total
                  ? '「' + context + '」后面没有可学习的例子。停下来补样本，不能编一张订单回执。'
                  : '训练集是空的。先增加至少一条材料。'}
              </p>
            )}
            <p>
              换成「取消申请」试试。模型只看最后一片「申请」，分不清要取消还是要换货。再试「换货进度」，这次连前文都没见过。
            </p>
          </div>
        </div>
        <details>
          <summary>这些参数从哪里来？</summary>
          <p>
            这是一个只看前一片的二元语言模型。先用教学词表规定候选范围，再给每一行的候选各一个可学习的得分。每行独立学习，使用
            Softmax 算出概率。
          </p>
          <p>
            新得分 = 旧得分 + 0.5 ×（候选的样本份额 −
            当前概率）。这相当于让这行的平均交叉熵损失做一次梯度下降。训练用温度
            1，推理时才允许改温度。这里没有用第 6 讲手算的预设向量。
          </p>
          <p>
            例如默认「已经」后有 4 次提交、1 次撤销。起初各占一半。提交的第一步是 0 + 0.5 × (0.8 −
            0.5) = 0.15。你可以改变样本比例，再核对自己这一行。
          </p>
        </details>
      </fieldset>
    </details>
  )
}

export function HeldOut() {
  const [steps, set] = useState(0)
  const [color, useColor] = useState(true)
  const r = fitCards(steps, color)
  const train = ['蓝卡 · 想换货', '红卡 · 不换了']
  const unknown = ['红卡 · 请帮我换货', '蓝卡 · 我不换']
  return (
    <details className="in-depth micro-train">
      <summary>过拟合实验 · 练过的和没练过的分开考</summary>
      <p>
        这次用两条线索。要求换货记作 +1，否定换货记作 −1。另一条线索是卡片颜色，蓝记 +2，红记
        −2。用前两张训练，另外两张只用来考试。
      </p>
      <div className="inside-grid">
        <div>
          <b>训练卡</b>
          <p>{train.join('　/　')}</p>
          <b>留出的新卡</b>
          <p>{unknown.join('　/　')}</p>
          <label className="mini-check">
            <input
              type="checkbox"
              checked={color}
              onChange={(e) => {
                useColor(e.target.checked)
                set(0)
              }}
            />
            把颜色也交给模型
          </label>
          <div className="g-buttons">
            <button type="button" disabled={steps >= 30} onClick={() => set(steps + 1)}>
              练一次
            </button>
            <button type="button" onClick={() => set(10)}>
              从头练十次
            </button>
            <button type="button" onClick={() => set(0)}>
              清空训练
            </button>
          </div>
        </div>
        <div className="inside-note" role="status">
          <b data-live-detail>
            练了 {steps} 次 · 训练误差 {cut(r.trainError)} · 新卡误差 {cut(r.heldError)}
          </b>
          <p>
            文字权重 {cut(r.language)}，颜色权重 {cut(r.color)}。
          </p>
          <svg
            viewBox="0 0 250 108"
            className="inside-curve"
            role="img"
            aria-label="横向为训练步数，纵向为平方误差。实线为训练卡，虚线为新卡。"
          >
            <path d="M16 6V93H243" fill="none" stroke="currentColor" />
            {(['trainError', 'heldError'] as const).map((field, i) => (
              <polyline
                key={field}
                fill="none"
                stroke={i ? 'currentColor' : 'var(--blue)'}
                strokeWidth="2.5"
                strokeDasharray={i ? '5 3' : undefined}
                points={Array.from({ length: steps + 1 }, (_, j) =>
                  [16 + (224 * j) / Math.max(10, steps), 93 - 31 * fitCards(j, color)[field]].join(
                    ',',
                  ),
                ).join(' ')}
              />
            ))}
          </svg>
          <small>实线是训练卡，虚线是新卡。两组误差相同时曲线重合。</small>
          <p>
            留出的红卡要求换货，预测分 {cut(r.held)}，
            {!steps ? '两类同分' : r.held > 0 ? '判换货' : '判退款'}。
          </p>
          <p>
            {!steps
              ? '颜色和去向在训练集里恰好总能对上。新卡换了颜色，还能对吗？'
              : color
                ? '训练卡越做越准，新卡却越错越远。模型过度依赖这两张卡碰巧都有的颜色规律。去掉颜色，再练十次。'
                : '这次只能看文字，新卡也能跟着改善。只测两张仍不够证明能处理所有说法。'}
          </p>
        </div>
      </div>
      <details>
        <summary>复算一次</summary>
        <p>
          正例的预测分 = 文字权重 + 2 × 颜色权重，目标分
          +1。负例的输入和目标同时取反。每步把目标减去预测得到差值，文字权重加 0.15
          倍差值，启用颜色时颜色权重另加 0.30 倍差值。新卡没有参加更新。
        </p>
      </details>
    </details>
  )
}

export function MultiDial() {
  const [knobs, update] = useState([1, 0, 0])
  const [example, select] = useState(0)
  const words = ['想换货', '不换了，退钱', '不要换货', '想退款']
  const active = [Number(words[example].includes('换')), Number(words[example].includes('不')), 1]
  const contributions = knobs.map((n, i) => n * active[i])
  const score = cut(contributions.reduce((a, b) => a + b, 0))
  const wanted = example === 0 ? '换货' : '退款'
  const result = score > 0.5 ? '换货' : score < 0.5 ? '退款' : '再确认'
  return (
    <details className="in-depth micro-train">
      <summary>多调两个数 · 能认出否定吗？</summary>
      <div className="inside-grid">
        <div>
          <Choice label="轮流测试" labels={words} value={example} pick={select} />
          {['换字权重', '不字权重', '起始分（偏置）'].map((name, i) => (
            <label key={name} className="inside-slider">
              <span>
                {name} <b>{knobs[i]}</b>
              </span>
              <input
                type="range"
                aria-label={name}
                value={knobs[i]}
                min="-1"
                max="1"
                step=".1"
                onChange={(e) =>
                  update(knobs.map((v, j) => (i === j ? e.target.valueAsNumber : v)))
                }
              />
            </label>
          ))}
          <div className="g-buttons">
            <button type="button" onClick={() => update([1, 0, 0])}>
              旋钮归位
            </button>
          </div>
        </div>
        <div className="inside-note" role="status">
          <b data-live-detail>
            合计 {score} · {result} · {result === wanted ? '分对了' : '还要调'}
          </b>
          <div className="micro-table">
            {['有「换」', '有「不」', '固定起点'].map((s, i) => (
              <div key={i}>
                <b>{s}</b>
                <span>
                  {active[i]} × {knobs[i]} = {contributions[i]}
                </span>
              </div>
            ))}
          </div>
          <p>三项相加，超过 0.5 送换货，低于它送退款。这里算的是分数，可能为负，也可能大于 1。</p>
          <p>
            试「不换了，退钱」。只把「不」的权重调到
            −1，再换回第一句。接着只改起始分，看哪几句一起受影响。偏置就像每张卡都先拿到的起始分。
          </p>
          <p>
            有更多旋钮也不保证理解语义。例如「不是不能换」里有两个否定，这里只能看见一个「不」的开关。
          </p>
        </div>
      </div>
    </details>
  )
}

export function AttentionTour() {
  const [focus, pick] = useState(0)
  const [step, move] = useState(0)
  const items = ['蓝色音箱', '红色耳机']
  const scores = focus === 0 ? [2, 0] : [0, 2]
  const p = Math.exp(scores[0]) / (Math.exp(scores[0]) + Math.exp(scores[1]))
  const weights = [p, 1 - p]
  const phases = ['找对象', '算相关', '分注意力', '合并信息']
  return (
    <details className="in-depth micro-train">
      <summary>换个提问对象 · 四步看注意力</summary>
      <div className="inside-grid">
        <div>
          <p>顾客买了蓝色音箱和红色耳机。只换提问对象，商品清单保持不动。</p>
          <Choice
            label="现在问哪件商品？"
            labels={['音箱什么颜色？', '耳机什么颜色？']}
            value={focus}
            pick={pick}
          />
          <Choice label="分步看这次查找" labels={phases} value={step} pick={move} />
          <div className="g-buttons">
            <button type="button" disabled={step === 0} onClick={() => move(step - 1)}>
              上一步计算
            </button>
            <button type="button" disabled={step === 3} onClick={() => move(step + 1)}>
              下一步计算
            </button>
          </div>
        </div>
        <div className="inside-note" role="status">
          <b data-live-detail>
            第 {step + 1} 步 · {phases[step]} ·{' '}
            {step === 3 ? (p > 0.5 ? '偏蓝' : '偏红') : focus ? '耳机' : '音箱'}
          </b>
          <div className="micro-table">
            {items.map((s, i) => (
              <div key={s}>
                <span>
                  <i className="micro-color" style={{ background: i ? '#dc3647' : '#3344dd' }} />
                  {s}
                </span>
                <span>
                  {step === 0
                    ? i
                      ? '[0, 1]'
                      : '[1, 0]'
                    : step === 1
                      ? '相关分 ' + scores[i]
                      : percent(weights[i])}
                </span>
                {step >= 2 && (
                  <>
                    <span>{i ? '红色信息' : '蓝色信息'}</span>
                    <progress aria-label={s + '注意力'} max={1} value={weights[i]} />
                  </>
                )}
              </div>
            ))}
          </div>
          {step === 0 && (
            <p>
              把要找的东西写成查询，{focus ? '耳机用 [0, 2]' : '音箱用 [2, 0]'}
              。每件商品有一对用来匹配的数字，叫键。颜色是想取回的信息，叫值。
            </p>
          )}
          {step === 1 && (
            <p>
              查询和键逐项相乘再相加。音箱得 {focus ? '0 × 1 + 2 × 0 = 0' : '2 × 1 + 0 × 0 = 2'}
              ，耳机得 {scores[1]}。再切换问题，比较两行。
            </p>
          )}
          {step === 2 && (
            <p>
              用 Softmax 把这两个相关分变成一共 100%
              的份额。高分物品分到更多注意力，另一件也有一点影响。
            </p>
          )}
          {step === 3 && (
            <p>
              蓝色用 [1, 0]，红色用 [0, 1]。两行分别乘上自己的份额再相加，得到 [{cut(p)},{' '}
              {cut(1 - p)}
              ]。现在换个问题，哪一列变大了？
            </p>
          )}
          <p>
            这里人为指定查询、键、值，略去缩放。真实模型会从向量计算它们。上方续写例子只有固定的末片加权，两种情况都要把信息按份额合起来。
          </p>
        </div>
      </div>
    </details>
  )
}
