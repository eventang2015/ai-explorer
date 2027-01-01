import { useEffect, useState } from 'react'
import { read, save, type Progress } from '../lib/learn'
import { revisit } from '../lib/mastery'
import { repeat, isDue, needsWork } from '../lib/recall'
import { reviewCards } from '../data/recall'
import './atlas.css'
type Page = { id: string; href: string; kicker: string }
function when(r: Progress) {
  if (isDue(r)) return '已到期'
  if (r.nextRecall)
    return (
      '下次 ' +
      new Date(r.nextRecall).toLocaleString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    )
  return r.nextRecall === 0 ? '已完成三轮' : '未排期'
}
export default function ReviewDesk({ pages }: { pages: Page[] }) {
  const [rows, set] = useState<Progress[]>([]),
    [index, select] = useState(0),
    [show, reveal] = useState(false),
    [message, say] = useState('')
  useEffect(() => {
    const sync = () => set(pages.map((p) => read(p.id)))
    const current = pages.map((p) => read(p.id))
    const first = current.findIndex((r) => isDue(r))
    select(
      first >= 0
        ? first
        : Math.max(
            0,
            current.findIndex((r) => needsWork(r) !== ''),
          ),
    )
    set(current)
    const timer = setInterval(sync, 60000)
    window.addEventListener('storage', sync)
    window.addEventListener('pageshow', sync)
    return () => {
      clearInterval(timer)
      window.removeEventListener('storage', sync)
      window.removeEventListener('pageshow', sync)
    }
  }, [pages])
  const r = rows[index] ?? {},
    item = pages[index],
    card = reviewCards[index]
  const anchor = revisit(r)
  function record(ok: boolean) {
    const patch = repeat(read(item.id), ok)
    if (!Object.keys(patch).length) {
      say('这是提前练习，原定时间保留。')
      return
    }
    const saved = save(item.id, patch)
    set(pages.map((p) => read(p.id)))
    say(
      saved
        ? (ok ? '已记录自评。' : '明天再试一次。') + when(read(item.id))
        : '本次自评未能保存在此浏览器。',
    )
    if (saved) reveal(false)
  }
  function change(i: number) {
    select(i)
    say('')
    reveal(false)
  }
  const due = rows.flatMap((p, i) => (isDue(p) ? [i] : []))
  return (
    <fieldset className="atlas" disabled={!rows.length}>
      <legend>复习卡 · 到期 {due.length} / 24</legend>
      <p>
        做完一讲的三项基础任务、通过挑战或完成陌生任务后，隔 1 天再来。想起来就再隔 3 天、7
        天。没想起就从明天重新开始。提前答对不跳级。旧记录没有日期时，可自行选题开始。
      </p>
      <label>
        选一讲　
        <select
          style={{
            maxWidth: '100%',
            fontSize: 16,
            color: 'inherit',
            background: 'var(--sheet)',
            padding: 8,
          }}
          value={index}
          onChange={(e) => change(Number(e.target.value))}
        >
          {pages.map(({ kicker }, i) => (
            <option key={i} value={i}>
              {i + 1} · {kicker} · {when(rows[i] ?? {})}
            </option>
          ))}
        </select>
      </label>
      <p className="fine">
        {when(r)}　{needsWork(r)}
      </p>
      <h2>{card[1]}</h2>
      <label>
        试着说出来，或写在这里（不保存）
        <textarea
          key={index}
          style={{
            display: 'block',
            fontSize: 16,
            width: '100%',
            background: 'var(--sheet)',
            color: 'inherit',
            padding: 12,
            borderRadius: 12,
          }}
          rows={3}
        />
      </label>
      {!show ? (
        <button onClick={() => reveal(true)}>对照参考</button>
      ) : (
        <div className="trace-box">
          <p>{card[2]}</p>
          <div className="g-buttons">
            <button onClick={() => record(true)}>我能解释</button>
            <button onClick={() => record(false)}>还没想起</button>
          </div>
        </div>
      )}
      <p role="status">{message}</p>
      <div className="g-links">
        <a
          href={
            item.href +
            (anchor === '#applied' && item.id === '0.06' ? '#industry' : anchor || '#reason')
          }
        >
          回到本讲
        </a>
        <a href={item.href + '#unknown'}>用新任务验证</a>
        {due.some((i) => i !== index) && (
          <button onClick={() => change(due.find((i) => i !== index)!)}>下一张到期卡 →</button>
        )}
      </div>
    </fieldset>
  )
}
