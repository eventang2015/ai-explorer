import { useState, useRef } from 'react'
import { Choice } from './MiniBench'
import samples from '../data/primer-vectors.json'
import './discovery.css'

export function SpeechSample() {
  const [heard, listen] = useState(false)
  const [guess, vote] = useState(-1)
  const box = useRef<HTMLDetailsElement>(null)
  const [n, select] = useState(2)
  const [show, set] = useState(false)
  const [cut, omit] = useState(false)
  const originals = ['我想换货', '我不想换货', '我不想换，我要退款']
  return (
    <details ref={box} className="record" data-followup-lab>
      <summary>换成语音 · 听实测，再找漏掉的字</summary>
      <p>
        三个虚构留言由 Microsoft Huihui Desktop 合成，用 Windows
        中文听写在本机各转写一次。网页回放录音和原始结果，不会打开麦克风。
      </p>
      <Choice
        label="先听，再猜它想办什么"
        labels={['第一条', '第二条', '第三条']}
        value={n}
        pick={(i) => {
          select(i)
          listen(false)
          vote(-1)
          set(false)
        }}
      />
      <audio
        controls
        onEnded={() => {
          listen(true)
          set(false)
        }}
        preload="none"
        style={{ width: '100%' }}
        key={n}
        aria-label={'留言 ' + (n + 1)}
        src={'/examples/voice/' + n + '.wav'}
      />
      <button
        type="button"
        onClick={() => {
          listen(true)
          set(false)
        }}
      >
        用文字核对原声
      </button>
      {heard && <p>原声记录 · {originals[n]}</p>}
      <Choice
        label="哪句保留了顾客的原意？"
        labels={originals}
        value={guess}
        pick={(v) => {
          vote(v)
          set(false)
        }}
      />
      <div className="g-buttons">
        <button
          onClick={() => {
            set(!show)
            if (!show && heard && guess === n)
              box.current?.dispatchEvent(new CustomEvent('ae:followup', { bubbles: true }))
          }}
        >
          {show ? '先藏起来' : '对照原句和转写'}
        </button>
      </div>
      {show && (
        <div className="proof" data-live-detail>
          <p>
            {!heard
              ? '先听完或读取原声记录，再选原话并核对。'
              : guess !== n
                ? '留意否定字和最后的诉求，再选一次。'
                : '核对正确。再对比机器听写丢了什么。'}
          </p>
          原句 · {originals[n]}
          <br />
          听写 · {n === 2 ? '我不想管我要退款' : originals[n]}
          <p>
            {n === 2
              ? '「换」被听成了「管」。如果只读文字，应该先请顾客确认意图。'
              : '这次保留了意思，不代表换个人说也能听对。'}
          </p>
        </div>
      )}
      <p>再做一次模拟。假设第二条留言在转写时丢了「不」。</p>
      <label className="mini-check">
        <input type="checkbox" checked={cut} onChange={() => omit(!cut)} />
        模拟漏字
      </label>
      <p data-live-detail={!show ? '' : undefined}>
        顾客说「我不想换货」→ 助手只读到「{cut ? '我想换货' : '我不想换货'}」→{' '}
        {cut ? '意图反了，回到录音核实' : '仍能看出不想换货'}
      </p>
    </details>
  )
}

export function RealVectors() {
  const [prediction, guess] = useState(-1)
  const [filter, limit] = useState(false)
  const box = useRef<HTMLDetailsElement>(null)
  const [n, pick] = useState(0)
  const r = samples.results[n]
  const sorted = r.scores
    .map((score, i) => ({ score, text: samples.docs[i] }))
    .sort((a, b) => b.score - a.score)
  return (
    <details className="record" ref={box} data-followup-lab>
      <summary>用真实向量复查 · 第一名也会排错吗？</summary>
      <p>
        上面的小地图把含义标在纸上。这里用本机 {samples.model} 分别把问题和五段材料转换成 512
        个数。先猜「退款到账时间」能排第几。
      </p>
      <p>
        把一句话切成片段，模型根据前后文算出每片的表示，再汇成一串数。这里用汇总位置的 512
        个数代表整句话。像地图坐标，但没有人手填「退款」这一列。
      </p>
      <Choice
        label="先猜「钱什么时候回来」的实测第一名"
        labels={['换货标题', '退款标题']}
        value={prediction}
        pick={(v) => {
          guess(v)
          pick(0)
          limit(false)
        }}
      />
      {prediction >= 0 && (
        <p>
          {prediction === 0
            ? '猜中了，但题目要查的是退款。'
            : '手绘地图确实如此。实测换货排在前面，看看两项相差多小。'}
          试第四种问法，给问题加上「退款」和「到账」。
        </p>
      )}
      <Choice
        label="只换问题，材料保持不动"
        labels={samples.results.map((x) => x.query)}
        value={n}
        pick={(v) => {
          pick(v)
          limit(false)
          if (v === 3 && prediction >= 0)
            box.current?.dispatchEvent(new CustomEvent('ae:followup', { bubbles: true }))
        }}
      />
      <label className="mini-check">
        <input type="checkbox" checked={filter} onChange={(e) => limit(e.target.checked)} />
        限定退款主题（教学过滤）
      </label>
      {filter && (
        <p>
          过滤后只留「退款到账时间」。标题没有写天数，仍不能承诺日期。若顾客本来问换货，限制错了还会漏掉正确资料。
        </p>
      )}
      <p>问题向量的前四个数　{r.first.join('，')} …</p>
      <div className="proof" aria-live="polite">
        {sorted.map((s, i) => (
          <div key={s.text} data-live-detail={i === 0 ? '' : undefined}>
            {i + 1} · {s.score.toFixed(4)}　{s.text}
          </div>
        ))}
      </div>
      <p>
        {
          [
            '这次「换货」略胜「退款」。换成第四种问法，看看补充「退款」和「到账」两个线索后谁排第一。',
            '没写「破损」也能找到拍照要求。再确认要拍几处。',
            '允许和不允许都在谈换货。相似度给出候选，规则是否有效还得另查。',
            '同一模型换个问法，第一名变了。找到退款到账的标题，能知道具体到账日期吗？',
          ][n]
        }
      </p>
      <small>
        本地实测回放 · 先将每串数字缩放到长度为
        1，再把对应位置相乘并加总，得到余弦相似度。分高表示方向更近。这里保留四位小数，没有调用在线服务。
      </small>
    </details>
  )
}
