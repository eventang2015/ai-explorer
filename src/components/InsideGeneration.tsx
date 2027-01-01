import { useEffect, useState } from 'react'
import { Choice, MiniBench, Trail } from './MiniBench'
import { Deeper, Slider } from './InsidePractice'
import { tokenId } from './InsideText'
import { primerLabs } from '../data/primer-labs'
import { ScoreTable } from './InsideScores'
import { Tiny, AttentionTour } from './InsideTiny'

type Vector = [number, number]
const vectors: Record<string, Vector> = {
  换货: [1, 0],
  申请: [0, 1],
  需要: [2.5, 1.5],
  已经: [4, 0],
  照片: [2, 1],
  订单号: [1, 2],
  提交: [2, 2],
  撤销: [1, 1],
}
const extraIds: Record<string, number> = { 照片: 87, 订单号: 88, 提交: 89, 撤销: 90 }
const display = (n: number) => Number(n.toFixed(2))
const pair = ([x, y]: Vector) => '[' + display(x) + ', ' + display(y) + ']'

// Artificial shortlist and recency attention. Each step uses the entire accepted prefix.
// Separating output directions from the input vectors makes the arithmetic inspectable.
function calculate(context: string[], boost: number, outputWeight: number) {
  const last = context.at(-1)!
  const candidates: [string, Vector][] =
    last === '申请'
      ? [
          ['需要', [0, 9]],
          ['已经', [12, 0]],
        ]
      : last === '需要'
        ? [
            ['照片', [outputWeight, 0]],
            ['订单号', [0, 4]],
          ]
        : last === '已经'
          ? [
              ['提交', [outputWeight, 0]],
              ['撤销', [0, 4]],
            ]
          : [
              ['停止', [2, 2]],
              ['。', [1, 0]],
            ]
  const total = context.length - 1 + boost
  const shares = context.map((word, i) => ({
    word,
    id: extraIds[word] ?? tokenId(word),
    vector: vectors[word],
    weight: i === context.length - 1 ? boost : 1,
  }))
  const summary: Vector = [0, 0]
  for (const { vector, weight } of shares) {
    summary[0] += (vector[0] * weight) / total
    summary[1] += (vector[1] * weight) / total
  }
  const values: [string, number][] = candidates.map(([name, [x, y]]) => [
    name,
    x * summary[0] + y * summary[1],
  ])
  return { candidates, total, shares, summary, values }
}
export function Generation({ id }: { id: string }) {
  const lab = primerLabs[id]
  const [prefix, setPrefix] = useState(0)
  const [choice, setChoice] = useState(0)
  const [step, setStep] = useState(1)
  const [paused, setPaused] = useState(false)
  const [automatic, play] = useState(false)
  const [halted, stop] = useState(false)
  const [boost, adjust] = useState(2)
  const [weight, setWeight] = useState(4)
  const [reviewing, review] = useState(false)
  const [comparison, compare] = useState(-1)
  const [head, tail] = lab.fields
  const active = step === 3
  const beginning = ['换货', '申请', head[1][prefix]]
  const pairScores = calculate(beginning, boost, weight).values
  const high = pairScores[0][1] >= pairScores[1][1] ? 0 : 1
  const chosen = choice === 0 ? high : 1 - high
  const sequence = [...beginning, pairScores[chosen][0]]
  const context = sequence.slice(0, 2 + step)
  const { values, shares, candidates, total, summary } = calculate(context, boost, weight)
  const selected = step === 0 ? prefix : step === 1 ? chosen : 0
  const next = values[selected][0]
  function rewind(n: number) {
    review(active && n === 2)
    compare(-1)
    play(false)
    stop(false)
    setStep(n)
    setPaused(false)
  }
  useEffect(() => {
    if (!automatic) return
    if (active) {
      play(false)
      return
    }
    const timer = window.setTimeout(() => setStep((n) => n + 1), 1250)
    return () => window.clearTimeout(timer)
  }, [automatic, step, active])
  return (
    <MiniBench
      id={id}
      title="把下一片接回前文"
      task="选第一片，再生成下一片。也可以从头自动演示，暂停后回退一步，比较候选表。全程只有教学数字，没有订单回执。"
      pass={reviewing && prefix === 1 && choice === 0 && chosen === 0 && comparison === 1}
      reset={() => {
        rewind(1)
        setPrefix(0)
        setChoice(0)
        adjust(2)
        setWeight(4)
      }}
      controls={
        <>
          <Choice
            group={0}
            label={head[0]}
            labels={head[1]}
            value={prefix}
            pick={(n) => {
              setPrefix(n)
              rewind(1)
            }}
          />
          <Choice
            group={1}
            label={tail[0]}
            labels={tail[1]}
            value={choice}
            pick={(n) => {
              setChoice(n)
              rewind(1)
            }}
          />
          <div className="g-buttons">
            <button
              type="button"
              className="mini-primary"
              disabled={active || halted || automatic}
              onClick={() => rewind(step + 1)}
            >
              生成下一片
            </button>
            <button
              type="button"
              disabled={active || halted}
              onClick={() => {
                stop(true)
                play(false)
                setPaused(false)
              }}
            >
              提前停止
            </button>
            <button type="button" disabled={automatic} onClick={() => rewind(0)}>
              重播
            </button>
          </div>
          <div className="g-buttons">
            <button
              type="button"
              onClick={() => {
                if (!automatic) {
                  review(false)
                  compare(-1)
                  stop(false)
                  if (!paused) setStep(0)
                }
                play(!automatic)
                setPaused(automatic)
              }}
            >
              {automatic ? '暂停' : paused && !active ? '继续生成' : '自动生成'}
            </button>
            <button
              type="button"
              disabled={step === 0}
              onClick={() => {
                rewind(step - 1)
                setPaused(true)
              }}
            >
              退一步
            </button>
          </div>
          {reviewing && (
            <Choice
              label="退回到做决定之前，比较这两个得分"
              labels={['句号得分更高', '停止得分更高']}
              value={comparison}
              pick={compare}
            />
          )}
        </>
      }
      extension={
        <>
          <Deeper label="拆开每一步 · 从编号到候选打分">
            <div>
              <p>
                ① 切片查编号，再用编号查一对数字。这对数字就是教学向量。编号沿用第 5
                讲，再加四个结尾。
              </p>
              <div className="inside-tokens">
                {shares.map(({ word, id, vector, weight }) => (
                  <div key={word}>
                    <b>{word}</b>
                    <span>ID {id}</span>
                    <span>{pair(vector)}</span>
                    <span>
                      {weight}/{total}
                    </span>
                  </div>
                ))}
              </div>
              <p>
                ② 最右一列是注意力份额。每一片提供一部分信息。这里给末片多一些份量，其他每片各一份。
              </p>
              <Slider
                label="末片关注倍数"
                min={1}
                max={5}
                step={1}
                value={boost}
                disabled={step > 1 || halted || automatic}
                onChange={adjust}
              />
              <Slider
                label="第一候选的输出权重"
                value={weight}
                min={0}
                max={8}
                step={1}
                disabled={step !== 1 || halted || automatic}
                onChange={setWeight}
              />
              <p>
                第二片之前，把「{pairScores[0][0]}」的输出权重从 4 调到
                0。看看得分、概率和高分候选一起怎样变。
                这是手动试改模型参数，实际训练会用误差来更新它。回到第二片之前才可以调，避免改写已经生成的历史。
              </p>
              <div className="g-buttons">
                <button
                  type="button"
                  onClick={() => {
                    adjust(2)
                    setWeight(4)
                    rewind(1)
                  }}
                >
                  回到默认打分
                </button>
              </div>
            </div>
            <div className="inside-note" role="status">
              <p>③ 把每行的两个数分别乘份额，再按列相加。下面最多保留两位小数。</p>
              <b data-live-detail>
                前文合成 {pair(summary)} · {values.map(([s, v]) => s + ' ' + display(v)).join('，')}
              </b>
              <p>④ 把合成的两个数分别乘上候选对应的两个数，再相加。</p>
              {candidates.map(([name, [x, y]], i) => (
                <div key={name}>
                  {name} · {display(summary[0])} × {x} ＋ {display(summary[1])} × {y} ≈{' '}
                  {display(values[i][1])}
                </div>
              ))}
              <p>
                ⑤{' '}
                {active
                  ? '已选停止标记，结束生成。'
                  : halted
                    ? '你提前停止了生成。'
                    : '下一片按本轮设置选「' + next + '」。选中后，它也会成为前文。'}
              </p>
              <p>
                为方便手算，每步只给两个候选。这里的关注份额和候选打分参数由人设定，真实模型会在训练中学习这些计算所用的参数。最后的得分还不是概率。
              </p>
            </div>
          </Deeper>
          <AttentionTour />
          <Tiny />
        </>
      }
    >
      <Trail items={[...context, ...(active ? ['停止'] : halted ? ['手动停下'] : [])]} />
      <small>
        {active || halted ? '最后一次候选' : '第 ' + (step + 1) + ' 步候选'} ·{' '}
        {active ? '已选停止' : halted ? '未继续选择' : '下一片选「' + next + '」'}
      </small>
      <ScoreTable names={values.map(([name]) => name)} scores={values.map(([, s]) => s)} />
      <strong>
        {halted ? '手动停止 · ' : ''}
        {context.join('')}
        {active || halted ? '' : '…'}
      </strong>
      {reviewing && (
        <p>
          {comparison < 0
            ? '这一步曾选中停止标记。现在你能比较两个得分吗？'
            : comparison === 0
              ? '再看停止和句号的原始得分。'
              : prefix === 1 && choice === 0
                ? '比较正确。停止标记不会写进回复，句号才会。'
                : '比较正确。再用「已经」和高分的一片，试一次任务要求的路线。'}
        </p>
      )}
      <p>
        {active
          ? '停止标记不会写进回复。点「退一步」核对刚才的得分。续写分数再高，也不能说明仓库已经收到申请。'
          : halted
            ? '提前叫停和选到停止标记是两种不同的结束方式。'
            : step === 2
              ? '刚选中的片段也进入了前文。看，新候选已经换了。'
              : '比较两条路。换一个开头，原来的候选还在吗？'}
      </p>
    </MiniBench>
  )
}
