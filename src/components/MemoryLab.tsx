import { useEffect, useState } from 'react'
const key = 'ae-memory-demo-v1'
const people = ['小林', '小陈']
const choices = ['邮件', '短信']
type Records = Record<string, string>
export default function MemoryLab() {
  const [user, setUser] = useState(people[0])
  const [room, select] = useState('A')
  const [threads, revise] = useState<Records>({})
  const [profiles, load] = useState<Records>({})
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
  return (
    <div className="memory-lab">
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
                notify('已进入会话 ' + r + '。留意单号和偏好是否一起出现。')
              }}
            >
              会话 {r}
            </button>
          ))}
        </div>
        <div className="memory-grid">
          <section>
            <b>
              短期 · {user}的会话 {room}
            </b>
            <p data-order>{order || '未提供订单号'}</p>
            <button
              onClick={() => {
                revise({ ...threads, [id]: user === '小林' ? 'AX1234' : 'BX5678' })
                notify('单号只记在当前身份和会话中。')
              }}
            >
              告诉助手单号
            </button>
          </section>
          <section>
            <b>长期 · {user}的通知偏好</b>
            <p data-pref>{pref || '未保存偏好'}</p>
            <div className="g-buttons">
              {choices.map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    store({ ...profiles, [user]: c }, '已按用户保存。可以切到另一会话或刷新。')
                    compare('')
                  }}
                >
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
          <input type="checkbox" checked={recall} onChange={() => setRecall(!recall)} />
          本轮读取长期偏好
        </label>
        <div role="status" className="fine">
          {notice}
        </div>
        <div className="now">
          <b>
            本轮上下文 · {user} / {room}
          </b>
          <p>问题　「哪一单？通过什么方式通知我？」</p>
          <p data-material>附加　{material}</p>
          <p>
            模拟答复　{order ? '你刚提到 ' + order + '。' : '请提供订单号。'}
            {visible ? '记录的偏好是' + pref + '。' : '请告诉我通知偏好。'}
          </p>
        </div>
        <div className="g-buttons">
          <button onClick={() => compare(user + ' / ' + room + ' · ' + material)}>
            保留本轮材料
          </button>
          <button
            onClick={() => {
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
        {prior && <p className="compare-note">对照记录　{prior}</p>}
      </fieldset>
    </div>
  )
}
