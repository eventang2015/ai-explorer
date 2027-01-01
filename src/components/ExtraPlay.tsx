import { useEffect, useState } from 'react'
import { Choice, Facts, Meters, MiniBench, Trail } from './MiniBench'

type LabProps = { id: string }

function Family({ id }: LabProps) {
  const labels = ['AI', '机器学习', '深度学习', '大语言模型']
  const [kind, pick] = useState(0)
  const [marks, set] = useState<number[]>([])
  const tasks = ['规则专家系统', '历史计票', '多层图像分类器', '大语言模型']
  const notes = [
    '依靠人写下的专家规则，不从记录学习。',
    '从历史记录统计柜台去向，没有多层网络。',
    '用多层网络给照片分类，不需要续写语言。',
    '这里指今天常见的、用深度网络训练的语言模型。',
  ]
  const ok = marks.length === kind && marks.every((n) => n < kind)
  return (
    <MiniBench
      id={id}
      title="售后系统里的四层关系"
      task="选一种做法。它所在的蓝框外面，还有哪些大类也包含它？把这些大类一一勾上。"
      reset={() => {
        pick(0)
        set([])
      }}
      pass={kind === 3 && ok}
      controls={
        <>
          <Choice
            label="门店用了什么？"
            labels={tasks}
            value={kind}
            pick={(n) => {
              pick(n)
              set([])
            }}
          />
          <fieldset>
            <legend>它也属于哪些外层？</legend>
            {labels.slice(0, 3).map((s, i) => (
              <label key={s} className="mini-check">
                <input
                  type="checkbox"
                  checked={marks.includes(i)}
                  onChange={() =>
                    set(marks.includes(i) ? marks.filter((v) => v !== i) : [...marks, i])
                  }
                />
                {s}
              </label>
            ))}
          </fieldset>
        </>
      }
    >
      <div className="mini-family">
        {labels.reduceRight<React.ReactNode>(
          (child, name, i) => (
            <div key={name} data-family-current={kind === i}>
              <b>
                {marks.includes(i) ? '✓ ' : ''}
                {name}
              </b>
              {child}
            </div>
          ),
          null,
        )}
      </div>
      <strong>
        {tasks[kind]} ·{' '}
        {ok ? '外层已找全' : marks.some((n) => n >= kind) ? '看一看蓝框外面' : '还有外层没勾'}
      </strong>
      <p>{notes[kind]}</p>
    </MiniBench>
  )
}

function Parameters({ id }: LabProps) {
  const [model, pickModel] = useState(1)
  const [format, pickFormat] = useState(0)
  const count = [0.5, 1, 3, 7][model]
  const bytes = [4, 2, 1][format]
  return (
    <MiniBench
      id={id}
      title="给模型的数字装箱"
      task="每格代表十亿个参数。选一个模型，再给每个数字分配空间。数字个数变了吗？整箱变大还是变小？"
      reset={() => {
        pickModel(1)
        pickFormat(0)
      }}
      pass={count === 3 && bytes === 2}
      controls={
        <>
          <Choice
            label="参数数量"
            labels={['0.5B', '1B', '3B', '7B']}
            value={model}
            pick={pickModel}
          />
          <Choice
            label="每个参数占用"
            labels={['4 字节', '2 字节', '1 字节']}
            value={format}
            pick={pickFormat}
          />
        </>
      }
    >
      <div className="mini-blocks" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <span
            key={i}
            data-active={i < count}
            style={count === 0.5 && i === 0 ? { width: '50%' } : undefined}
          >
            <i style={{ height: (i < count ? bytes * 25 : 0) + '%' }} />
            {i < count && count >= 1 ? '1B' : ''}
          </span>
        ))}
      </div>
      <Facts
        rows={[
          ['数字个数', count * 10 + ' 亿个参数'],
          ['只算参数', count * 10 + ' 亿 × ' + bytes + ' 字节'],
        ]}
      />
      <strong>约 {count * bytes} GB</strong>
      <p>
        B 在模型名里表示十亿，GB 在这里按十亿字节算。半格代表
        0.5B。运行时还要给输入和临时结果留空间。用更少的字节表示每个数，也可能改变回答。
      </p>
    </MiniBench>
  )
}

const tokenIds: Record<string, number> = { 换: 17, 货: 24, 退: 39, 换货: 82, 退款: 51, 款: 46 }
function Tokens({ id }: LabProps) {
  const [text, choose] = useState(0)
  const [method, split] = useState(0)
  const [at, inspect] = useState(-1)
  const labels = ['换货换货', '换货退款']
  const words = method ? labels[text].match(/../gu)! : Array.from(labels[text])
  const word = words[at]
  const copies = words.filter((w) => w === word).length
  return (
    <MiniBench
      id={id}
      title="把留言切开，查一查编号"
      task="同一段字可以切出多少片？换一种切法，再点一片，看看还有哪些位置使用同一编号。"
      reset={() => {
        choose(0)
        split(0)
        inspect(-1)
      }}
      pass={text === 0 && method === 1 && at === 1}
      controls={
        <>
          <Choice
            label="顾客连续输入"
            labels={labels}
            value={text}
            pick={(n) => {
              choose(n)
              inspect(-1)
            }}
          />
          <Choice
            label="演示词表"
            labels={['按字切', '按词切']}
            value={method}
            pick={(n) => {
              split(n)
              inspect(-1)
            }}
          />
          <fieldset>
            <legend>点一片查 ID</legend>
            <div className="g-buttons mini-tokens">
              {words.map((w, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={at === i}
                  aria-label={'第 ' + (i + 1) + ' 片，' + w}
                  onClick={() => inspect(i)}
                >
                  {w}
                </button>
              ))}
            </div>
          </fieldset>
        </>
      }
    >
      <div className="mini-token-grid">
        {words.map((w, i) => (
          <div key={i + w} data-match={word === w}>
            <span>{w}</span>
            <span>↓</span>
            <b>{word === w ? tokenIds[w] : '?'}</b>
          </div>
        ))}
      </div>
      <strong>
        {words.length} 片 ·{' '}
        {word ? '第 ' + (at + 1) + ' 片的 ID 是 ' + tokenIds[word] : '请选择一片'}
      </strong>
      <p>
        {word ? '「' + word + '」出现 ' + copies + ' 次。同一个词表里，同一片对应同一个编号。' : ''}
        这是自编词表。真实模型的切分边界可能落在词内，编号也会不同。
      </p>
    </MiniBench>
  )
}

function Api({ id }: LabProps) {
  const [order, select] = useState(0)
  const [mode, choose] = useState(0)
  const [step, move] = useState(0)
  const working = step === 1 || step === 2
  useEffect(() => {
    if (!working) return
    const timer = window.setTimeout(() => move(step + 1), 500)
    return () => window.clearTimeout(timer)
  }, [step, working])
  const codes = ['AX9909', 'AX1234']
  const states = ['成功', '查询超时', '服务出错']
  const same = order === 1
  const feedback =
    step < 3
      ? ''
      : mode === 1
        ? '未收到回信'
        : mode === 2
          ? '503 · 暂不可用'
          : same
            ? '200 · AX1234 运输中'
            : '200 · AX9909 待发货'
  const hint =
    mode === 1
      ? '没等到响应，不能推出还没发货。'
      : mode === 2
        ? '服务暂不可用，不能拿错误消息当物流记录。'
        : same
          ? '应用把匹配的回执翻译成一句话。换个单号，看看成功码够不够。'
          : '虽然接口成功返回，回执却属于另一单。不能把这份状态告诉小林。'
  return (
    <MiniBench
      id={id}
      title="跟一张查单请求走个来回"
      task="小林询问 AX1234。模拟门店应用通过 API 查单，观察发出去的编号和收到的回信。这里全程不联网。"
      reset={() => {
        move(0)
        select(0)
        choose(0)
      }}
      pass={same && mode === 0 && step === 3}
      controls={
        <>
          <Choice
            label="应用要查的订单"
            labels={codes}
            value={order}
            pick={(i) => {
              move(0)
              select(i)
            }}
          />
          <Choice
            label="模拟接口情况"
            labels={states}
            value={mode}
            pick={(i) => {
              move(0)
              choose(i)
            }}
          />
          <div className="g-buttons">
            <button
              type="button"
              className="mini-primary"
              disabled={working}
              onClick={() => move(1)}
            >
              发送请求
            </button>
          </div>
        </>
      }
    >
      <div className="mini-transfer" data-step={step} data-timeout={mode === 1}>
        <b>应用</b>
        <span aria-hidden="true">
          <i />
        </span>
        <b>门店</b>
      </div>
      <Facts
        rows={[
          ['顾客问', 'AX1234 到哪了？'],
          ['发出的请求', step ? '查单 ' + codes[order] : '尚未发送'],
          ['响应', feedback || (!step ? '—' : '等待中')],
        ]}
      />
      <strong>
        {
          [
            '准备查单',
            '请求发往门店',
            '等待门店结果',
            same && !mode ? '可以回复 · 运输中' : '暂时不能确认',
          ][step]
        }
      </strong>
      {step === 3 && <p>{hint}</p>}
    </MiniBench>
  )
}

const seed = '请给小林回复换货进度。'
function Prompt({ id }: LabProps) {
  const [text, write] = useState(seed)
  const [draft, submit] = useState('')
  const checks = ['只依据回执', '不要承诺']
  const [grounded, careful] = checks.map((s) => draft.includes(s))
  const reply = !grounded ? '已批准换货' : '换货申请待审批'
  return (
    <MiniBench
      id={id}
      title="改写给助手的任务单"
      task="回执 R7 只写着「待审批」。先试写一版，再把约束加入提示词，比较哪一处承诺消失了。"
      reset={() => {
        write(seed)
        submit('')
      }}
      pass={!!draft && grounded && careful}
      controls={
        <>
          <label className="mini-edit">
            提示词
            <textarea
              rows={4}
              value={text}
              maxLength={180}
              onChange={(e) => {
                write(e.target.value)
                submit('')
              }}
            />
          </label>
          <fieldset>
            <legend>点按插入，也可直接编辑</legend>
            <div className="g-buttons">
              {checks.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={text.includes(s) || text.length + s.length + 1 > 180}
                  onClick={() => {
                    write(text + s + '。')
                    submit('')
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="g-buttons">
            <button
              type="button"
              className="mini-primary"
              disabled={!text.trim()}
              onClick={() => submit(text)}
            >
              试写回复
            </button>
          </div>
        </>
      }
    >
      <Trail items={['R7 · 待审批', '提示词', '草稿']} />
      <strong>
        {draft ? reply + (careful ? '，送达时间未知。' : '，新音箱周五送到。') : '等你试写第一版'}
      </strong>
      {draft && (
        <Facts
          rows={[
            ['审批依据', grounded ? '符合回执' : '回执没说已批准'],
            ['送达承诺', careful ? '没有承诺日期' : '回执没有日期'],
          ]}
        />
      )}
      <p>
        这是关键词模拟器，只匹配上面两个短语。真实模型会理解更多表达，也可能忽略要求，应用仍要核对回执。
      </p>
    </MiniBench>
  )
}

function WindowLab({ id }: LabProps) {
  const options = ['闲聊', '当前问题', '同单回执', '回答要求']
  const content = ['今天天气很好', 'AX1234 到哪了？', 'AX1234 运输中', '只说已知状态，不猜日期']
  const [kept, set] = useState([0, 1, 2])
  const [full, warn] = useState(false)
  const pass = [1, 2, 3].every((i) => kept.includes(i))
  function toggle(i: number) {
    warn(false)
    if (kept.includes(i)) set(kept.filter((n) => n !== i))
    else if (kept.length < 3) set([...kept, i])
    else warn(true)
  }
  return (
    <MiniBench
      id={id}
      title="三格窗口，留给哪三张卡？"
      task="这次只能传入三张卡片。点已选卡片可取出，再点别的卡片填入空位。哪张取出后，助手就说不准订单进度了？"
      reset={() => {
        set([0, 1, 2])
        warn(false)
      }}
      pass={pass}
      controls={
        <fieldset>
          <legend>可用材料</legend>
          <div className="g-buttons mini-cards">
            {options.map((name, i) => (
              <button
                key={name}
                type="button"
                aria-pressed={kept.includes(i)}
                aria-label={name}
                onClick={() => toggle(i)}
              >
                <b>{name}</b>
                <span>{content[i]}</span>
              </button>
            ))}
          </div>
        </fieldset>
      }
    >
      <div className="mini-window">
        {Array.from({ length: 3 }, (_, i) => (
          <span key={i + (options[kept[i]] ?? '')} data-used={i < kept.length}>
            {options[kept[i]] ?? '空位'}
          </span>
        ))}
      </div>
      <strong>
        {full
          ? '已满，先取出一张'
          : !kept.includes(1)
            ? '缺问题，不知道要查什么'
            : !kept.includes(2)
              ? '缺回执，无法确认状态'
              : pass
                ? 'AX1234 正在运输中。'
                : '有状态，缺少回答要求'}
      </strong>
      <p>已用 {kept.length} / 3 格。本例按整张卡计数。真实窗口按 Token 计，还要为回复留出空间。</p>
    </MiniBench>
  )
}

function Embedding({ id }: LabProps) {
  const labels = ['什么时候能换货', '退款到账时间']
  const [mode, pick] = useState(0)
  const [choice, select] = useState(-1)
  const query = '钱什么时候回来'
  const overlap = labels.map((s) =>
    Array.from(new Set(s))
      .filter((ch) => query.includes(ch))
      .join(''),
  )
  const points = [
    [4, 1],
    [1, 4],
    [5, 1],
  ]
  const distance = points.slice(1).map(([x, y]) => Math.hypot(x - points[0][0], y - points[0][1]))
  const rank = mode
    ? Number(distance[1] < distance[0])
    : Number(overlap[1].length > overlap[0].length)
  return (
    <MiniBench
      id={id}
      title="同样在问时间，找哪一条？"
      task="小林问「钱什么时候回来」。一边按共同汉字数排，一边用表示意思的两列数字比距离。切换找法，再选一条材料。"
      reset={() => {
        pick(0)
        select(-1)
      }}
      pass={mode === 1 && choice === 1}
      controls={
        <>
          <Choice
            label="怎样找资料"
            labels={['按关键词', '按语义']}
            value={mode}
            pick={(i) => {
              pick(i)
              select(-1)
            }}
          />
          <Choice label="交给助手的材料" labels={labels} value={choice} pick={select} />
        </>
      }
    >
      {mode ? (
        <>
          <svg
            className="mini-map"
            role="img"
            aria-label="横轴退款、纵轴换货，小林的问题在退款到账时间附近"
            viewBox="0 0 248 188"
            fill="currentColor"
          >
            <path d="M23 12 V165 H229" fill="none" stroke="currentColor" />
            <text x="30" y="15">
              换货 ↑
            </text>
            <text x="188" y="183">
              退款 →
            </text>
            {points.slice(1).map(([x, y], i) => (
              <path
                key={i}
                d={'M151 133 L' + (23 + x * 32) + ' ' + (165 - y * 32)}
                stroke="var(--blue)"
                strokeWidth="2"
                strokeDasharray={i ? '' : '4 4'}
              />
            ))}
            {points.map(([x, y], i) => (
              <g key={i} transform={'translate(' + (23 + x * 32) + ' ' + (165 - y * 32) + ')'}>
                <circle r={5} fill="var(--blue)" />
                <text x={[-25, 8, 8][i]} y={[21, 5, -10][i]}>
                  {['提问', '换货', '退款'][i]}
                </text>
              </g>
            ))}
          </svg>
          <Facts
            rows={[
              ['问题', '[4, 1]'],
              ['换货', '[1, 4] · 距离 ' + distance[0].toFixed(2)],
              ['退款', '[5, 1] · 距离 ' + distance[1]],
            ]}
          />
        </>
      ) : (
        <>
          <Trail items={[query, '逐字比较', '共用「' + overlap[0] + '」']} />
          <Meters
            bars={labels.map((name, i) => [
              name.includes('换') ? '换货' : '退款',
              overlap[i].length,
            ])}
            max={query.length}
            unit=" 字"
          />
        </>
      )}
      <strong>排第一 · {labels[rank]}</strong>
      {choice >= 0 && (
        <p>
          {choice === 1
            ? '小林问退款进度，这条主题匹配。具体到账日仍得查记录。'
            : '「什么时候」相同，但换货和退钱是两件事。'}
        </p>
      )}
      <p>
        {mode
          ? '两列教学坐标分别表示退款、换货，直线距离越短越靠前。数值由人指定，真实向量通常由模型算出，各维未必有明确名字。'
          : '这里只数不重复的相同汉字。真实关键词检索还能给少见词更大权重。'}
      </p>
    </MiniBench>
  )
}

const activities: Record<string, React.ComponentType<LabProps>> = {
  '0.13': Family,
  '0.14': Parameters,
  '0.15': Tokens,
  '0.16': Api,
  '0.17': Prompt,
  '0.18': WindowLab,
  '0.19': Embedding,
}
export default function ExtraPlay({ id }: LabProps) {
  const Activity = activities[id]
  return <Activity id={id} />
}
