import { match, tickets } from '../lib/vote'
import { useState, useEffect } from 'react'
import { Pencil, RotateCcw } from 'lucide-react'
export const example = '我不想换了，直接退款。'
export function Highlight({ text }: { text: string }) {
  return (
    <>
      {text.split(/(退款|换)/).map((word, i) =>
        word === '换' || word === '退款' ? (
          <mark key={i} className={word === '换' ? 'purple' : 'mint'}>
            {word}
          </mark>
        ) : (
          word
        ),
      )}
    </>
  )
}
export function FeatureKeys({ text }: { text: string }) {
  const bits = ['换', '退款'].map((feature) => Number(text.includes(feature)))
  return (
    <div className="machine">
      <div className="key-row">
        {bits.map((v, i) => (
          <div key={i} className={'track ' + (i ? 'mint' : 'purple') + (v ? '' : ' off')}>
            <svg viewBox="0 0 180 150" preserveAspectRatio="none" aria-hidden="true">
              {Array.from({ length: 9 }, (_, j) => (
                <path
                  key={j}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  d={`M ${i ? 52 : 128} 0 C ${(i ? 41 : 119) + j * 2} 59 ${j * 19 + 15} 73 90 150`}
                />
              ))}
            </svg>
            <span className="key">
              <strong>{v}</strong>
            </span>
            <span className="term">{i ? '退款' : '换'}</span>
          </div>
        ))}
      </div>
      <span className="vector glass" aria-live="polite">
        特征向量　[{bits.join(', ')}]
      </span>
    </div>
  )
}
export default function Hero() {
  const [text, setText] = useState(example)
  const [ready, activate] = useState(false)
  useEffect(() => activate(true), [])
  const { label, index } = match(text, [
    { text: '换', label: '换货' },
    { text: '退款', label: '退款' },
  ])
  const reference = tickets.find((t) => t.text === text)?.label
  return (
    <div className="home-demo">
      <div className="try-examples" aria-label="切换示例">
        {[2, 5, 3].map((i, n) => (
          <button
            key={i}
            disabled={!ready}
            aria-pressed={tickets[i].text === text}
            onClick={() => setText(tickets[i].text)}
          >
            {['不想换', '不想退款', '换个说法'][n]}
          </button>
        ))}
      </div>
      <label className="hero-input glass">
        <span className="echo" aria-hidden="true">
          <Highlight text={text} />
        </span>
        <input
          aria-label="试着替换一句话，观察特征向量"
          disabled={!ready}
          maxLength={16}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {text === example ? (
          <Pencil size={18} />
        ) : (
          <button title="恢复示例" aria-label="恢复示例" onClick={() => setText(example)}>
            <RotateCcw size={18} />
          </button>
        )}
      </label>
      <FeatureKeys text={text} />
      <small className="bit-hint">出现记 1，没出现记 0</small>
      <div className="try-result" role="status">
        <strong>规则分到「{label}」</strong>
        {reference && <span>示例意图 · {reference}</span>}
        <p>
          {index === 0
            ? '先查「换」，命中就停，连「不想换」也算。'
            : index === 1
              ? '没有「换」，再查「退款」，这次命中了。'
              : '两个词都没找到，规则只好交给人。'}
          {reference
            ? reference === label
              ? '这次碰巧对了。'
              : '这次分错了。'
            : '自填句子请自己核对意图。'}
        </p>
        <a href="/learn/1.01/#lab-1">调换规则顺序，能两句都分对吗？ →</a>
      </div>
    </div>
  )
}
