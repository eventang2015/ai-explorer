import { useEffect, useState } from 'react'
import { Choice, MiniBench, Meters, Trail } from './MiniBench'
import { Deeper, Slider } from './InsidePractice'
import { tokenId } from './InsideText'
import { primerLabs } from '../data/primer-labs'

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
function calculate(context: string[], boost: number) {
  const last = context.at(-1)!
  const candidates: [string, Vector][] =
    last === '申请'
      ? [
          ['需要', [0, 9]],
          ['已经', [12, 0]],
        ]
      : last === '需要'
        ? [
            ['照片', [4, 0]],
            ['订单号', [0, 4]],
          ]
        : last === '已经'
          ? [
              ['提交', [4, 0]],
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
    display(x * summary[0] + y * summary[1]),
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
  const [head, tail] = lab.fields
  const active = step === 3
  const sequence = [
    '换货',
    '申请',
    head[1][prefix],
    (prefix ? ['提交', '撤销'] : ['照片', '订单号'])[choice],
  ]
  const context = sequence.slice(0, 2 + step)
  const { values, shares, candidates, total, summary } = calculate(context, boost)
  const selected = step === 0 ? prefix : step === 1 ? choice : 0
  const next = values[selected][0]
  function rewind(n: number) {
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
      pass={active && prefix === 1}
      reset={() => {
        rewind(1)
        setPrefix(0)
        setChoice(0)
        adjust(2)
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
        </>
      }
      extension={
        <Deeper label="拆开每一步 · 从编号到候选打分">
          <div>
            <p>
              ① 切片查编号，再用编号查一对数字。这对数字就是教学向量。编号沿用第 5 讲，再加四个结尾。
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
            <p>② 最右一列是注意力份额。每一片提供一部分信息。这里给末片多一些份量，其他每片各一份。</p>
            <Slider
              label="末片关注倍数"
              min={1}
              max={5}
              step={1}
              value={boost}
              disabled={active || halted || automatic}
              onChange={adjust}
            />
          </div>
          <div className="inside-note" role="status">
            <p>③ 把每行的两个数分别乘份额，再按列相加。下面最多保留两位小数。</p>
            <b>前文合成 {pair(summary)}</b>
            <p>④ 把合成的两个数分别乘上候选对应的两个数，再相加。</p>
            {candidates.map(([name, [x, y]], i) => (
              <div key={name}>
                {name} · {display(summary[0])} × {x} ＋ {display(summary[1])} × {y} ≈ {values[i][1]}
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
              为方便手算，每步只给两个候选。打分是相对份额。真实模型会学习向量、注意力与打分方式，通常还要把分数转换成概率。
            </p>
          </div>
        </Deeper>
      }
    >
      <Trail items={[...context, ...(active ? ['停止'] : halted ? ['手动停下'] : [])]} />
      <small>
        {active || halted ? '最后一次候选' : '第 ' + (step + 1) + ' 步候选'} ·{' '}
        {active ? '已选停止' : halted ? '未继续选择' : '下一片选「' + next + '」'}
      </small>
      <Meters bars={values} unit=" 分" />
      <strong>
        {halted ? '手动停止 · ' : ''}
        {context.join('')}
        {active || halted ? '' : '…'}
      </strong>
      <p>
        {active
          ? '停止标记不会写进回复。续写分数再高，也不能说明仓库已经收到申请。'
          : halted
            ? '提前叫停和选到停止标记是两种不同的结束方式。'
            : step === 2
              ? '刚选中的片段也进入了前文。看，新候选已经换了。'
              : '比较两条路。换一个开头，原来的候选还在吗？'}
      </p>
    </MiniBench>
  )
}
