import { useState } from 'react'
import { assemble, full, initial, minimal, samples, type Setup, type Options } from '../../lib/assembly'
import './assembly-guide.css'

// Every comparison uses the same simulator as the open workbench.
type Scene = {
  title: string
  question: string
  action: string
  why: string
  from: Setup
  task: Options['task']
  change?: Partial<Setup>
}
const scenes: Scene[] = [
  {
    title: '先听顾客想问什么',
    question: '如果只让模型组织语言，它手上有门店的照片要求吗？',
    action: '只交给模型回答',
    why: '它只拿到了顾客的问题。没有照片清单，不能把猜测当作门店规定。',
    from: minimal,
    task: 'photos',
  },
  {
    title: '让回答带上出处',
    question: '问题不改。先去店内找条款，再让模型用找到的原文回答，会多出什么？',
    action: '补入换货制度',
    why: '查到 S10-P@2 后，才有两张照片的依据。这种先查再答的办法叫检索增强生成（RAG）。',
    from: minimal,
    task: 'photos',
    change: { rag: true },
  },
  {
    title: '找回「上次那单」',
    question: '已经能查单，顾客却没写编号。翻一下这位顾客自己的历史记录会怎样？',
    action: '取回已核对的单号',
    why: '记忆带来 AX1234，查单工具才有目标。昨天保存的编号不能证明今天已经签收。',
    from: { ...minimal, tool: true },
    task: 'missing',
    change: { memory: true },
  },
  {
    title: '去订单系统查事实',
    question: '这次顾客直接给了编号。还需要读历史吗？不读历史，单独接上查单工具试试。',
    action: '调用查单工具',
    why: '工具是程序能调用的功能。签收事实来自查单回执。这里直接调用本地函数即可，不一定需要 MCP 这样的连接协议。',
    from: minimal,
    task: 'order',
    change: { tool: true },
  },
  {
    title: '看完回执，再选动作',
    question: '假设顾客要求提交换货。查到已有申请 R7 后，还应该走到确认关卡吗？',
    action: '改成已存在申请的工单',
    why: '这次只查一次，沿用 R7 就停。根据观察选择下一步的助手叫智能体（Agent）。这里用预设分支模拟它的选择，固定程序也能做这项检查。',
    from: full,
    task: 'submit',
  },
  {
    title: '谁能叫停办理？',
    question: '回到没有申请的工单。查单和查制度用完两次机会。多给一次机会，就能提交吗？',
    action: '上限从 2 调到 3',
    why: '管次数和执行条件的外围程序叫运行环境（Harness）。它让提案走到确认关卡。必须再由本人确认，写入才会从 0 变为 1。受理回执不能证明已寄出。',
    from: full,
    task: 'submit',
  },
]
type Then = (setup: Setup, options: Options) => void
export default function AssemblyGuide({ explore }: { explore: Then }) {
  const [step, select] = useState(0)
  const [changed, apply] = useState(false)
  const [confirmed, confirm] = useState(false)
  const scene = scenes[step]
  const last = step === scenes.length - 1
  const base: Options = { ...initial, task: scene.task, budget: last ? 2 : 3 }
  const options: Options = {
    ...base,
    task: step === 4 && changed ? 'repeat' : base.task,
    budget: last && !changed ? 2 : 3,
    confirmed,
  }
  const setup = changed ? { ...scene.from, ...scene.change } : scene.from
  const run = assemble(setup, options)
  const before = assemble(scene.from, base)
  function jump(next: number) {
    select(next)
    apply(false)
    confirm(false)
  }
  const visible = step > 0 || changed
  const trace = run.steps.filter(
    (item) =>
      [
        '查单回执',
        '读取记忆',
        '补入上下文',
        '确认关卡',
        'Harness 叫停',
        '根据回执改道',
        '模拟写入',
      ].includes(item.label) || item.label.startsWith('模拟决策'),
  )
  return (
    <section className="guided-assembly" aria-label="六步组装">
      <div className="ga-lead">
        <b>跟着做　{step + 1} / 6</b>
        <button onClick={() => explore(setup, options)}>进入自由探索 →</button>
      </div>
      <div className="ga-path" role="group" aria-label="选择引导步骤">
        {['问题', '制度', '记忆', '工具', '选路', '限制'].map((name, n) => (
          <button key={name} aria-current={n === step ? 'step' : undefined} onClick={() => jump(n)}>
            {name}
          </button>
        ))}
      </div>
      <h3>{scene.title}</h3>
      <div className="ga-ticket">「{samples[options.task]}」</div>
      <p>{scene.question}</p>
      <div className="g-buttons">
        <button
          className="ga-action"
          aria-pressed={changed}
          onClick={() => {
            apply(!changed)
            confirm(false)
          }}
        >
          {changed ? '还原这一步' : scene.action}
        </button>
        {last && changed && (
          <label>
            <input type="checkbox" checked={confirmed} onChange={() => confirm(!confirmed)} />{' '}
            模拟本人确认本次换货
          </label>
        )}
      </div>
      <div className="ga-output" aria-live="polite">
        <strong>{visible ? run.result : '先判断一下，手上有哪些材料？'}</strong>
        {visible && (
          <>
            <div className="ga-stats">
              <span>
                查单 <b>{run.reads}</b>
              </span>
              <span>
                选路 <b>{run.rounds}</b>
              </span>
              <span>
                写入 <b>{run.writes}</b>
              </span>
            </div>
            {trace.length > 0 && (
              <details>
                <summary>查看这轮动作和依据</summary>
                <ol>
                  {trace.map((s, i) => (
                    <li key={i}>
                      {s.label} · {s.info}
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </>
        )}
        {changed && (
          <div className="ga-reason">
            {step > 0 && <p>改动前　{before.result}</p>}
            <p>{scene.why}</p>
          </div>
        )}
      </div>
      <div className="g-buttons">
        <button onClick={() => jump(step - 1)} disabled={step === 0}>
          上一个练习
        </button>
        <button onClick={() => (last ? explore(setup, options) : jump(step + 1))}>
          {last ? '用这套设置自由探索' : '继续 · ' + scenes[step + 1].title}
        </button>
      </div>
    </section>
  )
}
