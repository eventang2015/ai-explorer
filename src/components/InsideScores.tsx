import { useState } from 'react'
import { Choice, MiniBench } from './MiniBench'
import { Slider } from './InsidePractice'
import { primerLabs } from '../data/primer-labs'

import { distribution, percent } from './inside-probability'
import { Tiny } from './InsideTiny'

export function ScoreTable({
  names,
  scores,
  temperature = 1,
}: {
  names: string[]
  scores: number[]
  temperature?: number
}) {
  const { weights, probabilities } = distribution(scores, temperature)
  return (
    <div className="score-steps">
      <table>
        <caption>Softmax · 温度 {temperature}</caption>
        <thead>
          <tr>
            <th>候选</th>
            <th>得分</th>
            <th>权重</th>
            <th>概率</th>
          </tr>
        </thead>
        <tbody>
          {names.map((name, i) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{+scores[i].toFixed(3)}</td>
              <td>{weights[i] < 0.000001 ? '＜0.000001' : +weights[i].toFixed(6)}</td>
              <td>{percent(probabilities[i])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="probability-band" aria-hidden="true">
        <i style={{ width: 100 * probabilities[0] + '%' }} />
      </div>
      <small>实色是第一项，条纹是第二项。再小的正概率也可能抽中，显示宽度有限。</small>
      <details>
        <summary>第一层 · 看懂份额</summary>
        <p>
          想象一条刻度从 0 到 100 的纸带。第一段给「{names[0]}」，它占 {percent(probabilities[0])}
          。第二段归「{names[1]}」。均匀抽一个位置，落在哪一段就选谁。
        </p>
        <p>
          分差不变时，调低温度，高分一段会变长。分数相同的两项仍然各占一半。真正抽一次，才知道这一回落在哪边。
        </p>
      </details>
      <details>
        <summary>第二层 · 怎样从得分算到概率？</summary>
        <p>
          先让最高分变成 0，所有分数同减一个数，保持分差不变。再除以温度。用指数函数 exp
          把每个结果变成正数，这就是这一步的临时权重。
        </p>
        <p>
          每项权重除以权重之和，得到抽中它的概率。这个过程叫
          Softmax。表格会取近似值，实际抽签用未舍入的数字。
        </p>
        <p>这里的临时权重随输入变化。第 4 讲训练出的权重是可学习参数，推理时没有改动。</p>
      </details>
      <details>
        <summary>第三层 · 跟着当前数值算一次</summary>
        {scores.map((score, i) => (
          <p key={i}>
            {names[i]} 的权重 ≈ exp(({+score.toFixed(3)} − {+Math.max(...scores).toFixed(3)}) ÷{' '}
            {temperature}) ≈ {+weights[i].toPrecision(4)}。
          </p>
        ))}
        <p>
          把「{names[0]}」的权重 {+weights[0].toPrecision(4)} 除以两项之和{' '}
          {+weights.reduce((a, b) => a + b).toPrecision(6)}，得到 {percent(probabilities[0])}
          。演算保留近似值，计算用原始数字。
        </p>
      </details>
    </div>
  )
}

const scoreSets = [
  { names: ['签收', '发出'], values: [Math.log(7), Math.log(3)] },
  { names: ['提交', '撤销'], values: [9, 1] },
]
function sample(seed: number, count: number, p: number) {
  let state = seed
  return Array.from({ length: count }, () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 2 ** 32 < p
  })
}

export function Sampling({ id }: { id: string }) {
  const lab = primerLabs[id]
  const [selection, select] = useState([0, 0])
  const [temperature, move] = useState(1)
  const [batch, draw] = useState(0)
  const [seed, change] = useState(43)
  const [mode, choose] = useState(0)
  const [baseline, save] = useState<number | null>(null)
  const { bars, rows, verdict } = lab.run(selection)
  const [concentrated, slot] = selection
  const { names, values } = scoreSets[mode]
  const p = distribution(values, temperature).probabilities[0]
  const results = sample(seed, batch, p)
  const count = results.filter(Boolean).length
  function reset() {
    select([0, 0])
    move(1)
    draw(0)
    change(43)
    choose(0)
    save(null)
  }
  function pin(size: number, t: number, nextSeed: number, nextMode: number) {
    if (size !== 100 || nextMode !== 0) {
      save(null)
      return
    }
    if (t === 1) save(sample(nextSeed, size, 0.7).filter(Boolean).length)
    else if (nextSeed !== seed) save(null)
  }
  return (
    <MiniBench
      id={id}
      title="同一张签，为什么换了词？"
      extension={<Tiny />}
      task="先固定第 8 张签，只改前面留给「签收」的票数。再比较同一组 100 次抽样在不同温度下的结果。"
      reset={reset}
      pass={
        concentrated === 1 &&
        slot === 0 &&
        mode === 0 &&
        batch === 100 &&
        baseline !== null &&
        temperature < 1
      }
      controls={
        <>
          {lab.fields.map(([label, labels], i) => (
            <Choice
              key={label}
              group={i}
              label={label}
              labels={labels}
              value={selection[i]}
              pick={(n) => select(selection.map((x, j) => (i === j ? n : x)))}
            />
          ))}
          <div
            className="mini-tickets"
            aria-label={'前 ' + bars![0][1] + ' 张签收，第 ' + rows[1][1] + ' 张被抽中'}
          >
            {Array.from({ length: 10 }, (_, i) => (
              <span data-hot={i < bars![0][1]} data-pick={Number(rows[1][1]) === i + 1} key={i}>
                {i + 1}
                <br />
                {i < bars![0][1] ? '签' : '发'}
              </span>
            ))}
          </div>
          <small>
            签＝签收，发＝发出。圈出第 {rows[1][1]} 张。十张票只演示位置，下面用连续的概率刻度精算。
          </small>
          <Choice
            label="用哪组得分做抽样？"
            labels={['签收和发出', '第 6 讲的提交和撤销']}
            value={mode}
            pick={(n) => {
              choose(n)
              pin(batch, temperature, seed, n)
            }}
          />
          <Slider
            label="采样温度"
            min={0.1}
            max={2}
            step={0.1}
            value={temperature}
            onChange={(v) => {
              move(v)
              pin(batch, v, seed, mode)
            }}
          />
          <div className="g-buttons">
            {[1, 10, 100].map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={batch === n}
                onClick={() => {
                  draw(n)
                  pin(n, temperature, seed, mode)
                }}
              >
                抽 {n} 次
              </button>
            ))}
            <button
              type="button"
              disabled={!batch}
              onClick={() => {
                pin(batch, temperature, seed + 1, mode)
                change(seed + 1)
              }}
            >
              换一组签
            </button>
            <button
              type="button"
              onClick={() => {
                move(1)
                pin(batch, 1, seed, mode)
              }}
            >
              回到温度 1
            </button>
          </div>
        </>
      }
    >
      <strong>十张票 · {verdict}</strong>
      <ScoreTable names={names} scores={values} temperature={temperature} />
      <b data-live-detail>
        第 {rows[1][1]} 张{Number(rows[1][1]) <= bars![0][1] ? '签收' : '发出'} · 理论 {names[0]}{' '}
        {percent(p)}
        {batch ? '，模拟抽中 ' + count + '/' + batch : '，尚未抽样'}
      </b>
      {batch > 0 && (
        <>
          <div className="inside-draw" aria-hidden="true">
            {results.map((v, i) => (
              <i key={i} data-hit={v} />
            ))}
          </div>
          <p>
            共 {batch} 次 · 实心是{names[0]} {count} 次，空心是{names[1]} {batch - count} 次。
            {count === batch ? '这批全选到第一项，仍不能证明下一次一定如此。' : ''}
          </p>
        </>
      )}
      {mode === 0 && baseline !== null ? (
        <p>
          同组温度 1 抽中签收 {baseline} 次。现在 {count} 次。只调温度时，签的位置没换。
        </p>
      ) : (
        <p>选「签收和发出」，在温度 1 抽 100 次，留下对照再降温。</p>
      )}
      <p>
        {mode === 0
          ? '上方十张教学票只能表示整成数。这里用 7 和 3 的自然对数做演示得分，温度 1 时恰好是七成和三成，0.4 时「签收」约占 89.27%，画成十张票才近似占九张。'
          : '这里复用了「换货申请已经」的得分。9 分和 1 分经过 Softmax，并不会变成九比一的概率。'}
      </p>
      <small>这两组抽样都没查物流。改变十张票的设置不会重置抽样。</small>
    </MiniBench>
  )
}
