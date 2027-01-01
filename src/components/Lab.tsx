import { useState, useRef, useEffect } from 'react'
import { FlaskConical, Maximize2, ArrowLeft, RotateCcw } from 'lucide-react'
import { Rules, Compare, Vote } from './labs/Intro'
import StageOne from './labs/stage1'
import Transport from './labs/Transport'
import Memory from './labs/Memory'
import SearchLab from './labs/search'
import Agents from './labs/Agents'
import Workflow from './labs/Workflow'
import Gateway from './labs/Gateway'
import Platform from './labs/Platform'
const labs = {
  9: Platform,
  1: StageOne,
  2: Transport,
  3: Memory,
  4: SearchLab,
  5: SearchLab,
  6: Agents,
  7: Workflow,
  8: Gateway,
}
import { labels, type Mode } from '../lib/practice'
import { recordLab, save, read } from '../lib/learn'
import { repo, tag, release, archive, lessonArchive, guide } from '../lib/links'
export function Lab({
  part,
  id,
  title,
  kind,
  initialFull = false,
}: {
  part: string
  id: string
  title: string
  kind: string
  initialFull?: boolean
}) {
  const [full, expand] = useState(initialFull)
  const [version, reset] = useState(0)
  const host = useRef<HTMLElement>(null)
  const restore = useRef<HTMLButtonElement>(null)
  const Interactive = labs[Number(id[0]) as keyof typeof labs]
  const local = kind !== '网页'
  const names: Record<string, string> = {
    rules: '实验 01　规则分类器',
    features: '实验 02　对比两句话',
    vote: '实验 03　训练你的第一个模型',
  }
  const file = 'labs/0' + id[0] + '/' + id + '.ts'
  useEffect(() => {
    if (!full) return
    const el = host.current!
    const siblings: HTMLElement[] = []
    for (
      let node: HTMLElement | null = el;
      node && node !== document.body;
      node = node.parentElement
    ) {
      for (const n of Array.from(node.parentElement!.children))
        if (n !== node && n instanceof HTMLElement && !n.inert) {
          siblings.push(n)
          n.inert = true
        }
    }
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') expand(false)
    }
    document.addEventListener('keydown', close)
    document.body.style.overflow = 'hidden'
    el.querySelector('button')?.focus()
    return () => {
      document.removeEventListener('keydown', close)
      document.body.style.overflow = ''
      siblings.forEach((s) => (s.inert = false))
      restore.current?.focus({ preventScroll: true })
    }
  }, [full])
  const [verified, mark] = useState(() => Boolean(read(id).reproduced))
  function tried() {
    if (!local) recordLab(id, part)
  }
  return (
    <section
      ref={host}
      className={'boxlab ' + (full ? 'fullscreen' : 'inline-lab')}
      data-theme={full ? 'dark' : undefined}
      role={full ? 'dialog' : 'region'}
      aria-modal={full || undefined}
      aria-label={names[part] || title}
    >
      <div className="labtop">
        {full && (
          <button onClick={() => expand(false)}>
            <ArrowLeft size={18} />
            返回课程
          </button>
        )}
        <b>
          <FlaskConical size={20} />
          {names[part] || title}
        </b>
        <div className="row">
          {full && (
            <small>{local ? kind + '练习' : id === '1.01' ? '浏览器实算' : '教学实验'}</small>
          )}
          {!local && (
            <button title="重置实验" aria-label="重置实验" onClick={() => reset((v) => v + 1)}>
              <RotateCcw size={17} />
            </button>
          )}
          <button ref={restore} className="expand-lab" hidden={full} onClick={() => expand(true)}>
            <Maximize2 size={17} />
            展开实验
          </button>
        </div>
      </div>
      <div
        key={version}
        className="experiment"
        onInput={tried}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) tried()
        }}
      >
        {local ? (
          <div className="pad stack">
            <strong>{kind}练习 · Node.js 与 TypeScript</strong>
            <p>
              使用 Node.js 24.14 或更高版本和 pnpm。在解压后的项目根目录运行{' '}
              <code>pnpm install --frozen-lockfile</code>
              。模型实验请先按环境说明启动本机服务，源码包不含模型权重。
            </p>
            <div className="row">
              <a className="chip" href={lessonArchive(id)}>
                下载本课实验包 ↓
              </a>
              <a href={archive}>完整仓库 ZIP</a>
              <a
                href={release}
                target="_blank"
                rel="noopener noreferrer"
                title="在新标签页查看本版发布说明"
              >
                {tag} ↗
              </a>
            </div>
            <pre>pnpm lab {id}</pre>
            <div className="row">
              <a
                target="_blank"
                rel="noopener noreferrer"
                href={repo + '/blob/' + tag + '/' + file}
              >
                查看源码 ↗
              </a>
              <a target="_blank" rel="noopener noreferrer" href={guide(id)}>
                环境说明 ↗
              </a>
              <button
                className="chip"
                onClick={async (e) => {
                  const b = e.currentTarget
                  try {
                    await navigator.clipboard.writeText('pnpm lab ' + id)
                    b.textContent = '已复制'
                  } catch {
                    b.textContent = '请选中上方命令复制'
                  }
                }}
              >
                复制命令
              </button>
            </div>
            <div className="row">
              <button
                className="chip"
                aria-pressed={verified}
                onClick={() => {
                  if (save(id, { reproduced: !verified })) mark(!verified)
                }}
              >
                {verified ? '已自报复现 · 撤销' : '我已在本地复现'}
              </button>
              <small>请核对运行结果后再标记。网页无法检测本机执行情况。</small>
            </div>
          </div>
        ) : part === 'rules' ? (
          <Rules />
        ) : part === 'features' ? (
          <Compare />
        ) : part === 'vote' ? (
          <Vote expanded={full} />
        ) : (
          <Interactive id={id} expanded={full} />
        )}
      </div>
    </section>
  )
}
const intro = [
  {
    q: '客服确认的「退款」或「换货」属于什么？',
    options: ['特征', '标签', '模型'],
    correct: 1,
    why: '标签是人工确认的目标类别。特征是用来判断的信息。',
  },
  {
    q: '使用训练好的模型判断一张新工单，属于哪一步？',
    options: ['训练', '标注', '推理'],
    correct: 2,
    why: '用已有规律做预测属于推理，换一条待判断消息无需重训。',
  },
  {
    q: '两条意图相反的消息被表示成相同数字，怎样让分类器有机会区分它们？',
    options: ['加入否定对象这一列', '把两列的顺序一起反过来', '给相同数字统一乘以十'],
    correct: 0,
    why: '增加算力无法找回丢掉的信息，新的特征可能保留否定对象。',
  },
  {
    q: '模型报告用户想退款的置信度是 99%，后端应该怎么做？',
    options: ['超过 95% 就提交，事后核对', '先查意图、权限和订单状态', '让第二个模型同意后执行'],
    correct: 1,
    why: '意图判断不能代替权限、退款资格、重复执行和业务状态检查。',
  },
]
export function Quiz({
  id,
  questions = intro,
  mode = 'quiz',
}: {
  id: string
  questions?: typeof intro
  mode?: Mode
}) {
  const [last, result] = useState(() => read(id)[mode])
  const field = `${mode}Choice` as const
  const [previous, remember] = useState(() => read(id)[field] || '')
  const replay = Boolean(document.getElementById('replay'))
  const retry = mode === 'transfer' ? 'predict' : 'transfer'
  const evidence = replay ? '#replay' : id === '1.01' ? '#lab-3' : '#lab-1'
  const [answers, set] = useState<Record<number, number>>({})
  const [sent, submit] = useState(false)
  return (
    <div className={'challenge stack ' + (mode === 'quiz' ? 'quiz' : mode)}>
      <div className="row">
        <strong>{labels[mode]}</strong>
        {last !== undefined && <small>上次提交 · {last ? '通过' : '待复习'}</small>}
      </div>
      {last === false && !sent && (
        <div className="review-prompt">
          <b>先找出漏看的条件</b>
          {questions.map(({ q, options, correct, why }, i) => {
            const j = Number(previous[i])
            return options[j] && j !== correct ? (
              <p key={q}>
                {questions.length > 1 && '第 ' + (i + 1) + ' 题 · '}你上次选了「{options[j]}」。
                {why}
              </p>
            ) : null
          })}
          <p>
            {!previous && '旧记录没有保留具体选项。'}只改一个条件，把前后的结果记下来，再回来重答。
          </p>
          <div className="row">
            <a href={evidence}>{replay ? '核对样本回放' : '回到实验验证'} →</a>
            <a href={'#' + retry}>{retry === 'transfer' ? '换一道迁移题' : '换一道预测题'} →</a>
          </div>
        </div>
      )}
      {questions.map(({ q, options, correct, why }, i) => (
        <fieldset className="stack" key={i}>
          <legend>{q}</legend>
          {options.map((opt, j) => (
            <label key={j}>
              <input
                type="radio"
                name={id + '-' + mode + '-' + i}
                checked={answers[i] === j}
                onChange={() => {
                  set({ ...answers, [i]: j })
                  submit(false)
                }}
              />{' '}
              {'ABC'[j]}. {opt}
            </label>
          ))}
          {sent && (
            <div className="summary" role="status">
              {answers[i] === correct ? '答对了' : '再想一想，答案为 ' + 'ABC'[correct]}。{why}
            </div>
          )}
        </fieldset>
      ))}
      <button
        className="btn primary"
        disabled={Object.keys(answers).length !== questions.length}
        onClick={() => {
          submit(true)
          const ok = questions.every((q, i) => answers[i] === q.correct)
          const choices = questions.map((_, i) => answers[i]).join('')
          if (save(id, { [mode]: ok, [field]: choices })) {
            result(ok)
            remember(choices)
          }
        }}
      >
        {mode === 'predict' ? '验证预测' : mode === 'transfer' ? '核对新场景' : '提交答案'}
      </button>
      {sent && !questions.every((q, i) => answers[i] === q.correct) && (
        <div className="row">
          <a href={evidence}>{replay ? '回放样本' : '重做实验'} →</a>
          <a href={'#' + retry}>用另一题检查理解 →</a>
        </div>
      )}
    </div>
  )
}
