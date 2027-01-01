import { useState, useEffect, type ReactNode } from 'react'
import { Tiny, HeldOut } from './InsideTiny'
import { Choice, Trail, Meters, MiniBench } from './MiniBench'

export function Deeper({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="in-depth">
      <summary>{label}</summary>
      <div className="inside-grid">{children}</div>
    </details>
  )
}

export function Slider({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.1,
  onChange,
  disabled,
}: {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
  disabled?: boolean
}) {
  const [ready, enable] = useState(false)
  useEffect(() => enable(true), [])
  return (
    <label className="inside-slider" inert={!ready}>
      <span>
        {label} <b>{value}</b>
      </span>
      <input
        aria-label={label}
        type="range"
        aria-hidden={!ready}
        {...{ min, max, step, value }}
        disabled={!ready || disabled}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
      />
    </label>
  )
}

export function SortCases({ onClassify }: { onClassify: (ok: boolean) => void }) {
  const examples = [
    ['没填订单号就停下。条件全部由店员写好。', 0, '规则写死了，没有训练样本。'],
    ['从留言的去向计算多数票，用查表来分流。', 1, '票数从样本学来，程序没搭多层网络。'],
    [
      '在几千张音箱照片上训练多层网络，输出有裂纹或没裂纹。',
      2,
      '它学会了图像分类。线索里没有让它写文字的任务。',
    ],
    ['用常见的大规模文字续写模型，起草给顾客的回复。', 3, '这次使用了能续写语言的深度学习模型。'],
  ] as const
  const [index, next] = useState(0)
  const [answers, put] = useState<number[]>([])
  const correct = examples.filter((e, i) => e[1] === answers[i]).length
  const [description, target, reason] = examples[index]
  const guess = answers[index]
  return (
    <Deeper label="给案例归类">
      <div>
        <p>读做法，选一个最具体、证据足够的类别。四个案例可以反复改。</p>
        <Choice
          label="抽一张工作卡"
          labels={['验单', '分流', '验图', '写信']}
          value={index}
          pick={next}
        />
        <p>{description}</p>
        <Choice
          label="这个案例放在哪层？"
          labels={['专家规则', '计票学习', '深度分类', '语言生成']}
          value={guess}
          pick={(v) => {
            put(Object.assign([...answers], { [index]: v }))
            if (index === 2) onClassify(v === target)
          }}
        />
      </div>
      <div className="inside-note" role="status">
        <b data-live-detail>
          归对了 {correct} / {examples.length} 张
        </b>
        <p>
          {guess === undefined
            ? '先看例子里有没有学习过程。'
            : (guess === target ? '归对了。' : '再想一想。') + reason}
        </p>
        <Trail
          items={examples.map(
            (e, i) =>
              ['验单', '分流', '验图', '写信'][i] +
              (answers[i] === undefined ? ' ?' : answers[i] === e[1] ? ' ✓' : ' ↺'),
          )}
        />
      </div>
    </Deeper>
  )
}

const fmt = (n: number) => +n.toFixed(3)
const loss = (w: number, labels: number[]) =>
  labels.reduce((s, y) => s + (w - y) ** 2, 0) / labels.length
const original = [1, 1, 0]
const refunds = [0, 0]
export function Adjust({ onFit }: { onFit: (ok: boolean) => void }) {
  const [w, change] = useState(0.2)
  const [target, set] = useState(1)
  return (
    <div className="learn-weight" data-view="weight">
      <div>
        <p>把含「换」的留言交给一个只有一个参数的小模型。权重 w 越靠近 1，越倾向换货。</p>
        <Choice
          label="这张便签的正确去向"
          labels={['不换了，退款', '想换货']}
          value={target}
          pick={(n) => {
            set(n)
            onFit(n === 1 && w === 1)
          }}
        />
        <Slider
          label="换货线索的权重"
          value={w}
          onChange={(v) => {
            change(v)
            onFit(target === 1 && v === 1)
          }}
        />
      </div>
      <div className="inside-note" role="status">
        <Trail items={['有「换」= 1', '乘 ' + w, '预测 ' + w]} />
        <Meters
          bars={[
            ['预测', w],
            ['目标', target],
          ]}
          max={1}
          unit=""
        />
        <b data-live-detail>
          平方误差 = ({w} − {target})² = {fmt(loss(w, [target]))}
        </b>
        <p>把差乘自己，偏高偏低都会扣分。换个标签再试。同一个权重，能让两张的误差都变成零吗？</p>
      </div>
    </div>
  )
}
export function AutoTrain({
  id,
  tally,
  reset,
}: {
  id: string
  tally: ReactNode
  reset: () => void
}) {
  const [rate, setRate] = useState(0.5)
  const [history, record] = useState([0.2])
  const [playing, play] = useState(false)
  const [frozen, freeze] = useState(false)
  const [example, test] = useState(-1)
  const [tested, mark] = useState<number[]>([])
  const [checkpoint, save] = useState<number | null>(null)
  const tuning = checkpoint !== null
  const labels = tuning ? refunds : original
  const w = history[history.length - 1]
  const step = history.length - 1
  const target = labels.reduce((s, y) => s + y, 0) / labels.length
  const advance = () => record((h) => [...h, h[h.length - 1] + rate * (target - h[h.length - 1])])
  useEffect(() => {
    if (!playing) return
    if (step >= 12) {
      play(false)
      return
    }
    const timer = window.setTimeout(advance, 420)
    return () => window.clearTimeout(timer)
  }, [playing, step, rate, tuning])
  function start(next: number | null) {
    save(next)
    play(false)
    freeze(false)
    test(-1)
    mark([])
    record([next ?? 0.2])
  }
  const errors = history.map((v) => loss(v, labels))
  const score = fmt(w)
  return (
    <MiniBench
      id={id}
      title="谁来调这个权重？"
      task="上讲你用手改。这次交给训练程序。换货记 1，退款记 0，三张便签都含「换」。训练到更倾向换货，冻结后对比两个意思相反的新问题。"
      pass={!tuning && frozen && w > 0.5 && step >= 2 && tested.includes(0) && tested.includes(1)}
      reset={() => {
        start(null)
        setRate(0.5)
        reset()
      }}
      extension={
        <>
          {tally}
          <HeldOut />
          <Tiny />
        </>
      }
      controls={
        <>
          <p>
            本轮目标是让{labels.join('、')}这组答案的平均平方误差尽可能小。目标位置是这组数的平均值{' '}
            {fmt(target)}。从 {fmt(history[0])} 出发，每步走完剩余距离的几成，叫作学习率。
          </p>
          <Slider label="学习率" value={rate} min={0.1} disabled={frozen} onChange={setRate} />
          <p>
            {frozen
              ? '已经冻结，推理不会更新参数。'
              : '下一步 = ' +
                score +
                ' + ' +
                rate +
                ' × (' +
                fmt(target) +
                ' − ' +
                score +
                ') ≈ ' +
                fmt(w + rate * (target - w)) +
                '。最多演示 12 步。'}
          </p>
          <div className="g-buttons">
            <button type="button" disabled={frozen || playing || step >= 12} onClick={advance}>
              训练一步
            </button>
            <button
              type="button"
              className="mini-primary"
              disabled={frozen || step >= 12}
              onClick={() => play(!playing)}
            >
              {playing ? '暂停训练' : '自动训练'}
            </button>
            <button
              type="button"
              disabled={!step || frozen}
              onClick={() => {
                play(false)
                freeze(true)
              }}
            >
              冻结权重
            </button>
            <button
              type="button"
              onClick={() => {
                start(null)
                setRate(0.5)
              }}
            >
              重新训练
            </button>
          </div>
          {frozen && (
            <>
              <Choice
                label="推理 · 给模型新留言"
                labels={['能换一个吗', '不换了，退钱']}
                value={example}
                pick={(n) => {
                  test(n)
                  if (!tested.includes(n)) mark([...tested, n])
                }}
              />
              {tested.length === 2 && !tuning && (
                <div className="g-buttons">
                  <button type="button" onClick={() => start(w)}>
                    只用两张退款样本微调
                  </button>
                </div>
              )}
            </>
          )}
        </>
      }
    >
      <Trail
        items={[
          tuning ? '微调' : '训练',
          '标签 ' + labels.join('、'),
          frozen ? '冻结后推理' : '第 ' + step + ' 步',
        ]}
      />
      <svg
        className="inside-curve"
        viewBox="0 0 264 125"
        role="img"
        aria-label={'平均平方误差由 ' + fmt(errors[0]) + ' 变为 ' + fmt(errors[step])}
      >
        <path d="M26 7V102H252" fill="none" stroke="currentColor" />
        <text x="8" y="14">
          1
        </text>
        <text x="8" y="105">
          0
        </text>
        <text x="191" y="119">
          12 步 →
        </text>
        <polyline
          points={errors.map((n, i) => 26 + 18 * i + ',' + (102 - 95 * n)).join(' ')}
          stroke="var(--blue)"
          strokeWidth="3"
          fill="none"
        />
        <circle fill="var(--blue)" cx={26 + 18 * step} cy={102 - 95 * errors[step]} r={5} />
      </svg>
      <strong>
        权重 {score} · 平均平方误差 {fmt(errors[step])}
        {example >= 0 && ' · 预测 ' + (w === 0.5 ? '平票' : w > 0.5 ? '换货' : '退款')}
      </strong>
      {frozen && !tuning && (step < 2 || w <= 0.5) && (
        <p>本次训练未满足条件。点「重新训练」，至少走两步，让权重超过 0.5 再冻结。</p>
      )}
      {frozen && (
        <p>
          推理对照 · {tested.length}/2 句。
          {tested.length === 2
            ? '两句都只有「换」这一个线索，权重没变，判断也一样。'
            : '再给它另一句留言。'}
        </p>
      )}
      <p>
        {frozen
          ? example < 0
            ? '选一条新留言。推理时，模型只读取这个数。'
            : '预测 ' +
              (w === 0.5 ? '平票' : w > 0.5 ? '换货' : '退款') +
              '，权重仍是 ' +
              score +
              '。'
          : '下一步向 ' +
            fmt(target) +
            ' 靠近。' +
            (step ? '冻结权重后就能试推理。' : '先走一步，再连续训练。')}
      </p>
      <p>
        {tuning
          ? '接着权重 ' +
            fmt(checkpoint!) +
            ' 训练。这次曲线只看新样本，原三张的平均误差现在是 ' +
            fmt(loss(w, original)) +
            '。不同样本的误差不能直接比。'
          : '换货两张，退款一张。三张看到的特征都一样，只能折中。这里用平均平方误差找折中点，权重大于 0.5 就判换货。'}
      </p>
    </MiniBench>
  )
}

export function CheckClaims({ receipt }: { receipt: number }) {
  const [marks, mark] = useState([-1, -1, -1])
  const [rewritten, rewrite] = useState(false)
  const targets = [
    [0, 1, 2],
    [0, 0, 2],
    [0, 0, 3],
    [2, 2, 2],
  ][receipt]
  const statements = ['申请编号是 R7', '已获批准', '周五一定送到']
  const categories = ['有依据', '与回执冲突', '缺资料', '夸大预计']
  const ready = marks.every((v) => v >= 0)
  const ok = marks.every((v, i) => v === targets[i])
  const responses = [
    '申请 R7 目前待审批，送达时间还要再查。',
    '申请 R7 已获批准，送达时间还要再查。',
    '申请 R7 已获批准，预计周五送到。',
    '现有记录属于 R8，请先核对申请号。',
  ]
  return (
    <Deeper label="逐句标注事实，再改写草稿">
      <div>
        <p>沿用上面选的回执。把草稿拆开，逐项标注。没有资料和资料明确写了相反的事，分开处理。</p>
        {statements.map((s, i) => (
          <Choice
            key={s}
            label={s}
            labels={categories}
            value={marks[i]}
            pick={(n) => {
              mark(marks.map((v, j) => (i === j ? n : v)))
              rewrite(false)
            }}
          />
        ))}
      </div>
      <div className="inside-note" role="status">
        <b data-live-detail>
          已核对 {marks.filter((n, i) => n === targets[i]).length}/3 ·{' '}
          {
            ['R7 待审批', 'R7 已批准', 'R7 已批准，预计周五送到', 'R8 已批准，预计周五送到'][
              receipt
            ]
          }
        </b>
        {marks.map((v, i) => (
          <p key={i}>
            {statements[i]} ·{' '}
            {v < 0
              ? '待核对'
              : v === targets[i]
                ? '✓ ' + categories[v]
                : receipt === 3
                  ? '记录属于另一单'
                  : i === 2
                    ? '看这张回执有没有日期，语气有多确定。'
                    : '再对一下编号和状态。'}
          </p>
        ))}
        <div className="g-buttons">
          <button type="button" disabled={!ready || !ok} onClick={() => rewrite(true)}>
            按证据改写
          </button>
        </div>
        <p>{rewritten ? responses[receipt] : '三处都标对，再看看哪些字能留下。'}</p>
      </div>
    </Deeper>
  )
}

export function AssembleReply({
  receipt,
  onCompare,
}: {
  receipt: number
  onCompare: (v: boolean) => void
}) {
  const [enabled, set] = useState([true, true, true])
  const [model, tool, guard] = enabled
  const state = !tool || receipt === 0 ? '缺回执' : receipt === 1 ? '有同单回执' : '另一单的回执'
  const reply = guard
    ? state === '有同单回执'
      ? '已受理，尚未批准。'
      : '状态待核对，先不承诺。'
    : model
      ? '已提交，请耐心等待。'
      : '没有可发送的文字。'
  return (
    <Deeper label="拆开应用 · 拿掉一个部件">
      <div>
        <p>
          沿用上面的仓库设置。在这家店，模型先写草稿，查单工具读记录，最后由核对程序选一句固定答复。
        </p>
        {['模型写草稿', '工具查仓库', '程序核对再回复'].map((s, i) => (
          <label key={i} className="mini-check">
            <input
              type="checkbox"
              checked={enabled[i]}
              onChange={() => {
                const next = enabled.map((v, j) => (i === j ? !v : v))
                set(next)
                onCompare(!next[0] && next[1] && next[2] && receipt === 1)
              }}
            />
            {s}
          </label>
        ))}
      </div>
      <div className="inside-note" role="status">
        <Trail
          items={[
            model ? '草稿说已提交' : '无草稿',
            tool ? state : '未查单',
            guard ? '核对后套用模板' : '直接转发',
          ]}
        />
        <b data-live-detail>顾客看到「{reply}」</b>
        <p>
          {!guard && model
            ? '跳过核对，草稿就能直接发出。说对也可能只是碰巧。'
            : !model && guard
              ? '即使关掉模型，应用仍能按记录套用固定模板。'
              : '查单负责找事实，生成只负责写字。换一张回执，看看哪些内容会变。'}
        </p>
      </div>
    </Deeper>
  )
}

export function FourRoutes({ cloud, tool }: { cloud: number; tool: number }) {
  const [logging, log] = useState(false)
  const [raw, send] = useState(false)
  const message = (raw ? 'AX1234 ' : '') + '音箱到哪了？' + (tool === 1 ? ' ＋ 运输中' : '')
  const destination = cloud ? '云端模型' : '本机模型'
  const paths: [string, string, boolean][] = [
    ['本机 → 门店', tool ? '订单号 AX1234' : '没有查单', !!tool],
    ['门店 → 本机', ['无查询', '运输中', '超时，未收到'][tool], tool === 1],
    ['本机 → ' + destination, message, !!cloud],
    [destination + ' → 本机', tool === 1 ? '答复含物流状态' : '答复无法确认', !!cloud],
  ]
  return (
    <Deeper label="追踪四段流向 · 再查日志">
      <div>
        <p>对应上方的生成位置与查单设置。点开一项，看看单号还可能经过哪些地方。</p>
        <label className="mini-check">
          <input type="checkbox" checked={raw} onChange={() => send(!raw)} />
          给模型附上原订单号
        </label>
        <label className="mini-check">
          <input type="checkbox" checked={logging} onChange={() => log(!logging)} />
          把模型输入复制到远端日志
        </label>
        <p>这里只做纸面推演，没有实际发送。换成云端还是本机，并不能单独决定是否要交出订单号。</p>
      </div>
      <div className="inside-note" role="status">
        {paths.map(([s, v, remote]) => (
          <div key={s} className="inside-route" data-cross={remote}>
            <b>
              {s} · {remote ? '跨设备' : '本机或无传输'}
            </b>
            <p>{v}</p>
          </div>
        ))}
        <p>日志 · {logging ? message : '未记录'}</p>
        <b>
          单号离开设备的去向 ·{' '}
          {[tool ? '门店' : '', cloud && raw ? '云端模型' : '', logging && raw ? '远端日志' : '']
            .filter(Boolean)
            .join('、') || '没有'}
        </b>
      </div>
    </Deeper>
  )
}
