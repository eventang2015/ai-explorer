import { Fragment, useState } from 'react'
import { Layout, Forecast, Slider, TextBox, Bar, fmt } from '../stage1/ui'
import { bm25, texts, postings, lookup, tokenize, first, second, fuse } from './rank'

export function Inverted() {
  const [s, query] = useState('摔坏'),
    [all, setAll] = useState(true),
    [alias, extend] = useState(false),
    [n, size] = useState(3)
  const documents = texts
    .slice(0, n)
    .map((d) => (d.id === 'P' && alias ? { ...d, text: d.text + ' 摔坏' } : d))
  const index = postings(documents)
  const terms = tokenize(s),
    ids = lookup(documents, s, all)
  return (
    <div className="fx-stack">
      <Forecast
        ask="原始三份材料中，同时含有「摔坏」与「换货」的有几份？"
        choices={['零份', '一份', '三份']}
      />
      <Layout
        controls={
          <>
            <b>文档 · 每个空格分隔一个词</b>
            {texts.map((d, i) => (
              <span key={d.id} className={i < n ? '' : 'fx-note'}>
                {d.id} · {documents[i]?.text ?? d.text + '（未入库）'}
              </span>
            ))}
            <Slider label="已入库份数" min={1} max={3} value={n} change={size} />
            <label>
              <input type="checkbox" checked={alias} onChange={(e) => extend(e.currentTarget.checked)} />{' '}
              给 P 增加「摔坏」
            </label>
            <TextBox label="查询词 · 用空格分开" value={s} change={query} />
            <div className="fx-line">
              {['破损', '摔坏 换货', '换货 截图'].map((t) => (
                <button key={t} onClick={() => query(t)}>
                  {t}
                </button>
              ))}
            </div>
            <div className="fx-line">
              <button aria-pressed={all} onClick={() => setAll(true)}>
                全部命中
              </button>
              <button aria-pressed={!all} onClick={() => setAll(false)}>
                任一命中
              </button>
            </div>
          </>
        }
      >
        <b>词项 → 原文编号</b>
        {[...index.entries()].map(([term, list]) => (
          <div key={term} className="fx-line fx-between">
            <span className={terms.includes(term) ? 'fx-accent' : ''}>{term}</span>
            <span>{list.join('、')}</span>
          </div>
        ))}
        <div className="fx-result fx-stack" aria-live="polite">
          {terms.map((t) => (
            <span key={t}>
              {t} → {index.get(t)?.join('、') || '空集'}
            </span>
          ))}
          <b className="fx-alt">
            {terms.length
              ? (all ? '交集' : '并集') + ' · ' + (ids.join('、') || '无结果')
              : '请先输入查询词'}
          </b>
        </div>
      </Layout>
    </div>
  )
}

export function BM25() {
  const [tf, count] = useState(1),
    [len, change] = useState(10),
    [b, tune] = useState(0.75)
  const { idf, df, mean, records } = bm25(tf, len, b)
  const [a, d] = records
  return (
    <div className="fx-stack">
      <Forecast ask="A、B 都出现两次「换货」，只把 A 拉长，谁更靠前？" choices={['A', 'B', '并列']} />
      <Layout
        controls={
          <>
            <Slider label="A 中「换货」的次数" min={0} max={6} value={tf} change={count} />
            <Slider label="A 的词项总数" min={6} max={40} value={len} change={change} />
            <Slider label="长度校正 b" min={0} max={1} step={0.05} value={b} change={tune} />
            <span className="fx-note">
              固定 k₁ = 1.2。B 为 2 次 / 10 词，C 为 0 次 / 10 词。改词频时以其他词替换，总词数不变。
            </span>
            <div className="fx-result">
              平均长度 {fmt(mean)} 词<br />
              含词文档 {df} / 3<br />
              逆文档频率 {fmt(idf, 5)}
            </div>
          </>
        }
      >
        <b>单词查询 · 换货</b>
        {records.map((r) => (
          <div key={r.id}>
            <div className="fx-line fx-between">
              <span>
                {r.id} · {r.tf} 次 / {r.len} 词
              </span>
              <b>{fmt(r.score, 5)}</b>
            </div>
            <Bar value={r.score / 2.2} alt={r.id === 'B'} />
            <span className="fx-note">
              增益 {r.tf} × 2.2 ÷ ({r.tf} + {fmt(r.norm)}) ≈ {fmt(r.gain, 5)}
            </span>
          </div>
        ))}
        <div className="fx-result" aria-live="polite">
          {Math.abs(a.score - d.score) < 1e-10 ? 'A、B 并列' : a.score > d.score ? 'A 在前' : 'B 在前'} ·
          得分 = 逆文档频率 × 增益
        </div>
        <span className="fx-note">
          所有条形共用 0 到 2.2 的固定刻度。C 参与平均长度和文档总数的计算。
        </span>
      </Layout>
    </div>
  )
}

function Board({
  label,
  items,
  update,
}: {
  label: string
  items: string[]
  update: (rows: string[]) => void
}) {
  return (
    <div className="fx-stack">
      <b>{label}</b>
      {items.map((s, i) => (
        <div className="fx-line fx-between" key={s}>
          <span>
            {i + 1} · {s}
          </span>
          <button
            disabled={!i}
            aria-label={label + '上移' + s}
            onClick={() => {
              const copy = items.slice()
              copy.splice(i, 1)
              copy.splice(i - 1, 0, s)
              update(copy)
            }}
          >
            上移
          </button>
        </div>
      ))}
    </div>
  )
}

export function RRF() {
  const [a, setA] = useState(first),
    [d, setD] = useState(second),
    [c, constant] = useState(60),
    [limit, cut] = useState(3)
  const merged = fuse(a.slice(0, limit), d.slice(0, limit), c)
  const term = (i: number) => (i ? '1/' + (c + i) : '0')
  return (
    <div className="fx-stack">
      <Forecast ask="把每榜截到前两名，S10-N 还能拿两份分吗？" choices={['能', '不能']} />
      <Layout
        controls={
          <>
            <Board label="关键词榜" items={a} update={setA} />
            <Board label="向量榜" items={d} update={setD} />
            <Slider label="每榜取前几名" value={limit} change={cut} min={1} max={3} />
            <Slider label="平滑常数 c" value={c} change={constant} min={0} max={60} />
          </>
        }
      >
        <b>按编号合并 · 从 1 开始排名</b>
        <div className="fx-cells">
          <span>编号</span>
          <span>关键词名次</span>
          <span>向量名次</span>
          {merged.map((r) => (
            <Fragment key={r.id}>
              <span>{r.id}</span>
              <span className="fx-value">{r.left || '未入榜'}</span>
              <span className="fx-value">{r.right || '未入榜'}</span>
            </Fragment>
          ))}
        </div>
        <div className="fx-result fx-stack" aria-live="polite">
          {merged.map((r, i) => (
            <div className="fx-line fx-between" key={r.id}>
              <b className={i === 0 ? 'fx-accent' : ''}>
                {i + 1} · {r.id}
              </b>
              <span>
                {term(r.left)} + {term(r.right)} ≈ {fmt(r.score, 6)}
              </span>
            </div>
          ))}
        </div>
        <span className="fx-note">两份榜单均为教学输入。同分按编号升序，截断线之外不计分。</span>
      </Layout>
    </div>
  )
}
