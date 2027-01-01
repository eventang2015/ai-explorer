import { useState } from 'react'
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
  return (
    <div className="home-demo">
      <label className="hero-input glass">
        <span className="echo" aria-hidden="true">
          <Highlight text={text} />
        </span>
        <input
          aria-label="试着替换一句话，观察特征向量"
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
    </div>
  )
}
