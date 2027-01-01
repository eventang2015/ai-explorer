import { useEffect, useState, useRef } from 'react'
import './discovery.css'
const key = 'ae-memory-demo-v1'
const people = ['小林', '小陈']
const choices = ['邮件', '短信']
type Records = Record<string, string>
export default function MemoryLab() {
  const box = useRef<HTMLDivElement>(null)
  const [savedInA, mark] = useState(false)
  const [user, setUser] = useState(people[0])
  const [room, select] = useState('A')
  const [threads, revise] = useState<Records>({})
  const [profiles, load] = useState<Records>({})
  const [paused, pause] = useState(false)
  const [temporary, override] = useState(false)
  const [recall, setRecall] = useState(true)
  const [notice, notify] = useState('先在会话 A 留下两条线索，再去会话 B 看看。')
  const [ready, start] = useState(false)
  const [prior, compare] = useState('')
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? '{}')
      load(
        Object.fromEntries(
          people.filter((p) => choices.includes(raw?.[p])).map((p) => [p, raw[p]]),
        ),
      )
    } catch {
      notify('浏览器无法读取偏好，仍可试用页面内的记忆。')
    }
    start(true)
  }, [])
  function store(next: Records, msg: string) {
    load(next)
    try {
      if (Object.keys(next).length) localStorage.setItem(key, JSON.stringify(next))
      else localStorage.removeItem(key)
      notify(msg)
    } catch {
      notify('只更新了本页，浏览器未能保存修改。刷新后请重新核对。')
    }
  }
  const id = user + room
  const order = threads[id]
  const pref = profiles[user]
  const visible = recall && pref
  const material =
    [order && '单号 ' + order, visible && '偏好 ' + pref].filter(Boolean).join('，') ||
    '没有附加资料'
  function tell() {
    revise({ ...threads, [id]: user === '小林' ? 'AX1234' : 'BX5678' })
    notify('单号只记在当前身份和会话中。')
  }
  function remember(c: string) {
    store({ ...profiles, [user]: c }, '已按用户保存。可以切到另一会话或刷新。')
    if (user === '小林') {
      mark(c === '邮件' && room === 'A')
      pause(false)
    }
    compare('')
  }
  useEffect(() => {
    if (
      user === '小林' &&
      threads['小林A'] &&
      room === 'B' &&
      savedInA &&
      paused &&
      visible === '邮件' &&
      !order
    )
      box.current?.dispatchEvent(
        new CustomEvent('ae:task', { bubbles: true, detail: { id: '0.03', pass: true } }),
      )
  }, [user, threads, room, savedInA, visible, order, paused])
  function dropZone(which: string, take: () => void) {
    return {
      onDragOver: (e: React.DragEvent) => e.preventDefault(),
      onDrop: (e: React.DragEvent) => {
        e.preventDefault()
        const item = e.dataTransfer.getData('application/x-memory')
        if (!item || !ready) return
        if (item === which) take()
        else notify('这张卡没放进去。订单号只在本次对话用，长期保存的是经同意的通知偏好。')
      },
    }
  }
  return (
    <div className="memory-lab" ref={box}>
      <p className="fine">
        使用虚构身份，短期记录只在当前页面中。点击保存后，长期偏好会写入本浏览器，直到删除或清除站点数据。没有模型请求，也不会发送通知。
      </p>
      <fieldset disabled={!ready}>
        <div className="g-buttons">
          {people.map((p) => (
            <button
              key={p}
              aria-pressed={p === user}
              onClick={() => {
                setUser(p)
                override(false)
                compare('')
                notify('已切换身份，只读取当前用户的记录。')
              }}
            >
              {p}
            </button>
          ))}
          {['A', 'B'].map((r) => (
            <button
              key={r}
              aria-pressed={room === r}
              onClick={() => {
                select(r)
                override(false)
                notify('已进入会话 ' + r + '。留意单号和偏好是否一起出现。')
              }}
            >
              会话 {r}
            </button>
          ))}
        </div>
        <div className="g-buttons clues">
          <span className="fine">把线索拖入下方对应区域，或直接点按钮。</span>
          <button
            draggable
            onDragStart={(e) => e.dataTransfer.setData('application/x-memory', 'order')}
            onClick={tell}
          >
            本次单号 · {user === '小林' ? 'AX1234' : 'BX5678'}
          </button>
          <button
            draggable
            onDragStart={(e) => e.dataTransfer.setData('application/x-memory', 'email')}
            onClick={() => remember('邮件')}
          >
            同意以后用邮件
          </button>
        </div>
        <div className="memory-grid">
          <section {...dropZone('order', tell)}>
            <b>
              短期 · {user}的会话 {room}
            </b>
            <p data-order>{order || '未提供订单号'}</p>
            <button onClick={tell}>告诉助手单号</button>
          </section>
          <section {...dropZone('email', () => remember('邮件'))}>
            <b>长期 · {user}的通知偏好</b>
            <p data-pref>{pref || '未保存偏好'}</p>
            <div className="g-buttons">
              {choices.map((c) => (
                <button key={c} onClick={() => remember(c)}>
                  同意保存{c}
                </button>
              ))}
              <button
                disabled={!pref}
                onClick={() => {
                  const next = { ...profiles }
                  delete next[user]
                  store(next, '已撤回并删除此人的实验偏好。会话里的单号仍可单独存在。')
                  compare('')
                }}
              >
                撤回并删除
              </button>
            </div>
          </section>
        </div>
        <label className="recall">
          <input
            type="checkbox"
            checked={recall}
            onChange={() => {
              if (
                visible === '邮件' &&
                user === '小林' &&
                room === 'B' &&
                savedInA &&
                threads['小林A'] &&
                !order
              )
                pause(true)
              setRecall(!recall)
            }}
          />
          本轮读取长期偏好
        </label>
        {savedInA && room === 'B' && user === '小林' && (
          <p className="fine">
            {order
              ? '本轮也带了单号，请清空实验重新尝试。'
              : paused
                ? recall
                  ? '重新开启后，偏好又回来了。'
                  : '偏好簿没有删，重新打开读取再对照。'
                : '只带来了邮件吗？现在关闭读取，再打开一次。'}
          </p>
        )}
        <div role="status" className="fine">
          {notice}
        </div>
        <div className="now">
          <b>
            本轮上下文 · {user} / {room}
          </b>
          <p>问题　「哪一单？通过什么方式通知我？」</p>
          <div className="flow-chips" aria-label="偏好经过了哪几步">
            <span>
              {user} · {pref ? '已同意保存' + pref : '尚无记录'}
            </span>
            →<span>{!recall ? '本轮不读' : pref ? '读到' + pref : '未读到偏好'}</span>→
            <span>{visible ? '附到问题后' : '未附偏好'}</span>
          </div>
          <p data-material>附加　{material}</p>
          <p>
            模拟答复　{order ? '你刚提到 ' + order + '。' : '请提供订单号。'}
            {temporary
              ? '本次用短信，长期设置未修改。'
              : visible
                ? '记录的偏好是' + pref + '。'
                : '请告诉我通知偏好。'}
          </p>
        </div>
        <div className="g-buttons">
          <button onClick={() => compare(user + ' / ' + room + ' · ' + material)}>
            保留本轮材料
          </button>
          <button
            onClick={() => {
              mark(false)
              pause(false)
              override(false)
              revise({})
              store({}, '两个虚构用户的实验数据均已清除。课程笔记与进度未改动。')
              select('A')
              setUser(people[0])
              setRecall(true)
              compare('')
            }}
          >
            清空记忆实验
          </button>
        </div>
        <details className="record">
          <summary>再试一次 · 暂停读取和删除有什么差别？</summary>
          <p>
            保存邮件后，先关闭读取，再打开。然后改存短信，撤回并删除，再关开一次。哪一次可以找回偏好？
          </p>
          <p aria-live="polite">
            {pref
              ? visible
                ? '本轮用了' + pref + '。改存另一种偏好会覆盖原值。'
                : '本轮看不见，浏览器仍有' + pref + '。重新打开就能读到。'
              : '没有保存的偏好。打开读取也不会凭空出现。'}
          </p>
          <p>这里只演示当前浏览器中的一份记录。真实服务还要分别说明聊天记录和备份怎样处理。</p>
        </details>
        <details className="record">
          <summary>这次临时改用短信，要改掉长期偏好吗？</summary>
          <p>只讨论本轮怎样回复。顾客没有授权修改以后的设置，切换会话后临时要求就失效。</p>
          <label className="mini-check">
            <input type="checkbox" checked={temporary} onChange={() => override(!temporary)} />
            顾客说「仅这次发短信」
          </label>
          <p data-live-detail>
            偏好簿 · {pref || '空'}　这次建议 · {temporary ? '短信' : visible || '询问本人'}
            。下一次对话 · {visible || '重新询问'}。未发送通知。
          </p>
          <button onClick={() => override(false)}>模拟下一轮，撤掉临时要求</button>
        </details>
        {prior && <p className="compare-note">对照记录　{prior}</p>}
      </fieldset>
    </div>
  )
}
