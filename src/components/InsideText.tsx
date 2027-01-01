import { useState, useEffect } from 'react'
import samples from '../data/primer-tokens.json'
import { Choice, MiniBench } from './MiniBench'
import { Deeper, Slider } from './InsidePractice'

const tokenIds: Record<string, number> = {
  换: 17,
  货: 24,
  退: 39,
  换货: 82,
  退款: 51,
  款: 46,
  音箱: 63,
  订单: 66,
  申请: 77,
  已经: 85,
  需要: 86,
}
export function piecesOf(text: string, merge: boolean) {
  const chars = Array.from(text)
  const tokens: string[] = []
  for (let i = 0; i < chars.length; i++) {
    const pair = chars[i] + (chars[i + 1] ?? '')
    if (merge && i + 1 < chars.length && Object.hasOwn(tokenIds, pair)) {
      tokens.push(pair)
      i++
    } else tokens.push(chars[i])
  }
  return tokens
}
export const tokenId = (w: string) => tokenIds[w] ?? 1000 + w.codePointAt(0)!
const piecesById = new Map(Object.entries(tokenIds).map(([piece, id]) => [id, piece]))
// Only IDs made by the teaching tokenizer enter this decoder.
const decode = (ids: number[]) =>
  ids.map((id) => piecesById.get(id) ?? String.fromCodePoint(id - 1000)).join('')
const printable = (w: string) => ({ ' ': '空格', '\n': '换行', '\t': '制表' })[w] ?? w
function RecordedPieces({ sample }: { sample: (typeof samples)[number] }) {
  const [length, setLength] = useState(0)
  const bytes = sample.slices
    .slice(0, length)
    .flatMap((piece) =>
      piece.startsWith('字节 ')
        ? piece.slice(3).split(' ').map(Number)
        : Array.from(new TextEncoder().encode(piece)),
    )
  // stream=true holds an incomplete UTF-8 suffix instead of displaying a replacement character.
  const view = new TextDecoder().decode(new Uint8Array(bytes), { stream: true })
  return (
    <>
      <div className="piece-grid">
        {sample.slices.map((part, i) => (
          <span key={i} data-byte={part.startsWith('字节 ')}>
            {part.replaceAll(' ', '␣')}
            <b>{sample.ids[i]}</b>
          </span>
        ))}
      </div>
      <small>␣ 代表空格。虚线框内是原始字节，单片不一定能显示完整的字。</small>
      <div className="g-buttons">
        <button
          type="button"
          disabled={length === sample.ids.length}
          onClick={() => setLength(length + 1)}
        >
          解码下一片
        </button>
        <button type="button" onClick={() => setLength(sample.ids.length)}>
          全部解码
        </button>
        <button type="button" onClick={() => setLength(0)}>
          从头解码
        </button>
      </div>
      <p data-live-detail>
        已读 {length}/{sample.ids.length} 片 · {view || '等待读入'}
        {bytes.length > new TextEncoder().encode(view).length ? '（等后面的字节）' : ''}
      </p>
    </>
  )
}
export function Tokens({ id }: { id: string }) {
  const [text, write] = useState(samples[0].text)
  const [method, split] = useState(0)
  const [at, inspect] = useState(-1)
  const [sequence, enter] = useState<number[]>([])
  const [answer, show] = useState<string | null>(null)
  const words = piecesOf(text, !!method)
  const sample = samples.find((item) => item.text === text)
  const labels = samples.slice(0, 2).map((s) => s.text)
  const word = words[at]
  const copies = words.filter((w) => w === word).length
  const dictionary = Array.from(new Set([17, 24, 51, 82, ...words.map(tokenId)]))
  function clearCode() {
    enter([])
    show(null)
  }
  function change(next: string) {
    write(next)
    inspect(-1)
    clearCode()
  }
  return (
    <MiniBench
      id={id}
      title="把留言切开，查一查编号"
      task="先按词切，再点第二片查编号。接着反过来试。按顺序选编号，看解码器能否拼回原句。"
      reset={() => {
        change(labels[0])
        split(0)
      }}
      pass={
        text === labels[0] && method === 1 && at === 1 && answer === text && sequence.length === 2
      }
      controls={
        <>
          <Choice
            label="顾客连续输入"
            labels={labels}
            value={labels.indexOf(text)}
            pick={(n) => change(labels[n])}
          />
          <label className="mini-edit">
            自己输入
            <textarea
              maxLength={48}
              rows={2}
              value={text}
              onChange={(e) => change(e.target.value)}
            />
          </label>
          <Choice
            label="教学词表"
            labels={['按字切', '按词切']}
            value={method}
            pick={(n) => {
              split(n)
              inspect(-1)
              clearCode()
            }}
          />
          <fieldset>
            <legend>点一片查 ID</legend>
            <div className="g-buttons mini-tokens">
              {words.map((w, i) => (
                <button
                  type="button"
                  key={i}
                  aria-pressed={i === at}
                  aria-label={'第 ' + (i + 1) + ' 片，' + printable(w)}
                  onClick={() => inspect(i)}
                >
                  {printable(w)}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="decode-panel">
            <legend>试试解码 · 按顺序选 ID</legend>
            <div className="g-buttons">
              {dictionary.map((value) => (
                <button
                  type="button"
                  key={value}
                  disabled={sequence.length >= 48}
                  onClick={() => {
                    enter([...sequence, value])
                    show(null)
                  }}
                >
                  {value}
                </button>
              ))}
            </div>
            <p>待解码　{sequence.join(' → ') || '还没选编号'}</p>
            <div className="g-buttons">
              <button
                type="button"
                disabled={!sequence.length}
                onClick={() => {
                  enter(sequence.slice(0, -1))
                  show(null)
                }}
              >
                撤回末片
              </button>
              <button type="button" disabled={!sequence.length} onClick={clearCode}>
                清空编号
              </button>
              <button
                type="button"
                className="mini-primary"
                disabled={!sequence.length}
                onClick={() => show(decode(sequence))}
              >
                解码
              </button>
            </div>
          </fieldset>
        </>
      }
      extension={
        <Deeper label="查看本机实测的分词边界与解码">
          <div>
            <Choice
              label="换一条录好的原文"
              labels={samples.map((v) => v.text)}
              value={samples.findIndex((v) => v === sample)}
              pick={(i) => change(samples[i].text)}
            />
            <p>
              选一条记录会替换上方输入。编号来自 Qwen2.5 0.5B Instruct Q4_K_M 的
              /tokenize，未添加特殊词元。网页只回放记录。
            </p>
          </div>
          <div className="inside-note" role="status">
            {sample ? (
              <>
                <b data-live-detail>
                  实测 {sample.ids.length} 片 · 教学词表 {words.length} 片
                </b>
                <p>{sample.text}</p>
                <p>实测 ID　{sample.ids.join(' · ')}</p>
                <RecordedPieces key={sample.text} sample={sample} />
                <p>教学 ID　{words.map(tokenId).join(' · ')}</p>
                <p>即使片数相同，两套编号也各有一本词表，不能拿到对方那里直接查。</p>
              </>
            ) : (
              <p>这段自填文字没有实测记录。选一条样本再比较。</p>
            )}
          </div>
        </Deeper>
      }
    >
      <div className="mini-token-grid">
        {words.map((w, i) => (
          <div key={i + w} data-match={word === w}>
            <span>{printable(w)}</span>
            <span>↓</span>
            <b>{word === w ? tokenId(w) : '?'}</b>
          </div>
        ))}
      </div>
      <strong>
        {words.length} 片 ·{' '}
        {word
          ? '第 ' + (at + 1) + ' 片的 ID 是 ' + tokenId(word)
          : words.length
            ? '请选择一片'
            : '先写一句话'}
        {answer !== null && ' · 解码「' + answer + '」'}
      </strong>
      {answer !== null && (
        <p>
          {answer !== text
            ? '和原文不同。每个编号对应一片，交换顺序也会改变结果。'
            : sequence.length !== words.length
              ? '拼回了原文，但不是当前切法产生的编号序列。用当前词表的边界再试。'
              : '逐个查回片段，再顺序拼接，就能还原原文。编号本身没有字面含义。'}
        </p>
      )}
      {word && (
        <p>
          「{printable(word)}」出现 {copies} 次。相同片段查到同一个编号，所在位置可以不同。
        </p>
      )}
      <p>
        这里只合并「换货、退款、音箱、订单、申请、已经、需要」。其他字按 Unicode
        码点切，一个表情也可能有多片。没有专用编号时用码点加 1000。
      </p>
    </MiniBench>
  )
}

export function WindowBudget({
  names,
  content,
  kept,
  report,
}: {
  names: string[]
  content: string[]
  kept: number[]
  report: (s: string) => void
}) {
  const [manual, setManual] = useState<number[] | null>(null)
  const selected = manual ?? kept
  const toggle = (n: number) =>
    setManual(selected.includes(n) ? selected.filter((i) => i !== n) : [...selected, n])
  const [limit, resize] = useState(32)
  const [reserve, leave] = useState(4)
  const [shorten, compress] = useState(false)
  const lengths = content.map(
    (s, i) => piecesOf(i === 3 && shorten ? '据实答，不猜' : s, true).length,
  )
  const used = selected.reduce((n, i) => n + lengths[i], 0)
  const spare = limit - used - reserve
  const whole = [1, 2, 3].every((n) => selected.includes(n))
  const message = !whole
    ? '缺材料'
    : spare < 0
      ? '超过 ' + -spare + ' 片，不能发送'
      : reserve < 4
        ? '本例回复至少需要 4 片'
        : '能装下 · 运输中。'
  useEffect(() => report(message), [report, message])
  return (
    <Deeper label="换成不同长度的 Token 窗口">
      <div>
        <p>
          先带入上面选的卡片。这次不限制张数，只限制总片数。试试能否装下全部四张，别忘了给回复留位置。
        </p>
        <p>
          本次至少留 4
          片给回复。先选好三张卡，看还差多少。可以扩大容量，或用更少的字表达同一条要求。
        </p>
        <label className="mini-check">
          <input type="checkbox" checked={shorten} onChange={() => compress(!shorten)} />
          压缩要求为「据实答，不猜」
        </label>
        <Slider label="窗口容量" value={limit} min={12} max={48} step={1} onChange={resize} />
        <Slider label="预留回复" value={reserve} min={1} max={12} step={1} onChange={leave} />
        <div className="g-buttons">
          {names.map((n, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={selected.includes(i)}
              onClick={() => toggle(i)}
            >
              {n} · {lengths[i]} 片
            </button>
          ))}
          <button type="button" disabled={!manual} onClick={() => setManual(null)}>
            重新带入上面的选择
          </button>
        </div>
      </div>
      <div className="inside-note" role="status">
        <b>
          输入 {used} ＋ 回复 {reserve} ／ 容量 {limit}
        </b>
        <div className="inside-window" aria-hidden="true">
          {Array.from({ length: Math.max(used + reserve, limit) }, (_, i) => (
            <i
              key={i}
              data-type={
                i >= limit ? 'over' : i < used ? 'in' : i < used + reserve ? 'out' : 'empty'
              }
            />
          ))}
        </div>
        <b data-live-detail>
          {spare < 0 ? '超过 ' + -spare + ' 片，不能发送' : '还可放 ' + spare + ' 片'}
        </b>
        {spare >= 0 && (
          <p>
            {!selected.includes(1)
              ? '没有顾客问题。'
              : !selected.includes(2)
                ? '没有这张订单的回执。'
                : !selected.includes(3)
                  ? '有状态，但缺少回答要求。'
                  : reserve < 4
                    ? '材料足够，但回复不足 4 片。'
                    : '材料足够，可以转述运输中。'}
          </p>
        )}
        <p>
          实心是输入，条纹是预留回复，交叉纹是溢出。试着缩小窗口，注意即使只有三张也可能装不下。
        </p>
        <p>沿用第 5 讲的教学词表逐卡切分，不计模板。实际请求要用配套分词器核对整包内容。</p>
      </div>
    </Deeper>
  )
}

export function MapPractice() {
  const [score, rate] = useState([0, 0])
  const [point, move] = useState([4, 1])
  const [checked, check] = useState(false)
  const [x, y] = point
  const da = Math.hypot(x - 1, y - 4)
  const db = Math.hypot(x - 5, y - 1)
  const label = da === db ? '距离相同' : da < db ? '换货更近' : '退款更近'
  function relocate(event: React.PointerEvent<SVGSVGElement>) {
    const svg = event.currentTarget
    const matrix = svg.getScreenCTM()
    if (!matrix) return
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    const cell = (n: number) => Math.min(5, Math.max(0, Math.round(n)))
    move([cell((p.x - 30) / 32), cell((182 - p.y) / 32)])
  }
  return (
    <Deeper label="手动打分，再拖动问题点">
      <div>
        <p>问题是「钱什么时候回来」。每个不重复的相同汉字算 1 分。两个标题各能得几分？</p>
        {['什么时候能换货', '退款到账时间'].map((s, i) => (
          <Slider
            key={s}
            label={s + '得分'}
            value={score[i]}
            max={7}
            step={1}
            onChange={(n) => {
              rate(score.map((v, j) => (i === j ? n : v)))
              check(false)
            }}
          />
        ))}
        <div className="g-buttons">
          <button type="button" onClick={() => check(true)}>
            核对分数
          </button>
        </div>
        {checked && (
          <p role="status">
            {score[0] === 4 && score[1] === 1 ? '两个分数都对。' : '再数一次。'}
            第一条有「什么时候」四个字，第二条只有「时」。
          </p>
        )}
      </div>
      <div className="inside-note">
        <p>现在改用意思。拖动圆点，或用下方滑块，模拟模型把同一句话放在另一个位置。</p>
        <svg
          className="inside-map"
          viewBox="0 0 246 212"
          role="img"
          aria-label={'当前问题在 ' + x + '、' + y + '，' + label}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            relocate(e)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) relocate(e)
          }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <path
              key={i}
              d={'M30 ' + (22 + i * 32) + 'h160 M' + (30 + i * 32) + ' 22v160'}
              stroke="var(--line)"
              fill="none"
            />
          ))}
          <text x={42} y={12}>
            换货 ↑
          </text>
          <text x={153} y={203}>
            退款 →
          </text>
          <path
            d={'M62 54 L' + (30 + x * 32) + ' ' + (182 - y * 32) + ' L190 150'}
            stroke="var(--blue)"
            fill="none"
            strokeDasharray="4 3"
          />
          <rect x={56} y={48} width={12} height={12} />
          <text x={76} y={57}>
            换货
          </text>
          <rect x={184} y={144} width={12} height={12} />
          <text x={201} y={154}>
            退款
          </text>
          <circle
            cx={30 + x * 32}
            cy={182 - y * 32}
            r="10"
            stroke="var(--blue)"
            strokeWidth="3"
            fill="var(--sheet)"
          />
        </svg>
        <Slider label="退款坐标" max={5} step={1} value={x} onChange={(v) => move([v, y])} />
        <Slider label="换货坐标" max={5} step={1} value={y} onChange={(v) => move([x, v])} />
        <p role="status">
          距离 · 换货 {da.toFixed(2)}，退款 {db.toFixed(2)}。{label}。
        </p>
        <p>你改的是坐标，没有改顾客的问题。坐标给错了，距离算得再准也可能选错资料。</p>
      </div>
    </Deeper>
  )
}
