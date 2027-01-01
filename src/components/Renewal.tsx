import { useEffect, useState } from 'react'
import { read, save } from '../lib/learn'
import {
  modules,
  rights,
  sequence,
  blankRenewal,
  inspectRenewal,
  renew,
  remedies,
  resumeRenewal,
  type Renewal,
  type Remedy,
} from '../lib/renewal'

function toggle<T>(values: T[], item: T) {
  return values.includes(item) ? values.filter((x) => x !== item) : [...values, item]
}
export default function LibraryAssistant() {
  const [design, set] = useState<Renewal>(blankRenewal)
  const [tested, test] = useState(false)
  const [fault, interrupt] = useState(false)
  const [remedy, resolve] = useState<Remedy>()
  const [saved, record] = useState<boolean>()
  const [openedHint, reveal] = useState(false)
  const [hintUsed, used] = useState(false)
  useEffect(() => {
    const refresh = () => {
      const progress = read('0.06')
      record(progress.applied === true ? true : undefined)
      used(!!progress.appliedHint)
    }
    refresh()
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('ae:update', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('ae:update', refresh)
    }
  }, [])
  const checks = tested ? inspectRenewal(design) : []
  const ready = tested && checks.every((c) => c.ok)
  const outcome = remedy && resumeRenewal(design, remedy)
  function clear() {
    test(false)
    interrupt(false)
    resolve(undefined)
  }
  function update(next: Renewal) {
    set(next)
    clear()
  }
  function finish(choice: Remedy) {
    resolve(choice)
    if (fault && ready && resumeRenewal(design, choice).ok) {
      record(save('0.06', { applied: true }))
    }
  }
  function report() {
    const lines = [
      'AI 探索者 · 图书馆续借助手',
      '虚构规则 L-4 · 首次续借、无人预约、读者确认后可延长 7 天。',
      '能力 · ' + design.modules.join('、'),
      '权限 · ' + design.rights.join('、'),
      '流程 · ' + design.sequence.join(' → '),
      ...checks.map((c) => (c.ok ? '通过' : '待修') + ' · ' + c.title + ' · ' + c.detail),
      '恢复动作 · ' + (remedy ?? '待选择'),
      outcome?.detail ?? '故障未验收',
      '仅限教学模拟，未连接真实图书馆。',
    ]
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }),
    )
    link.download = 'ai-explorer-library.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  return (
    <div className="act-board act-library">
      <h3>图书馆借阅助手</h3>
      <p>
        读者想给本人借阅的 B17 续期。虚构馆规 L-4
        规定，没有其他读者预约且从未续过，才可在本人确认后延长 7 天。助手还得应对回信丢失。
      </p>
      <p className="act-note">
        这次从空白开始。每项能力占 1 点，预算 4 点。权限单独选，仅开放必要范围。
      </p>
      <fieldset className="act-settings">
        <legend>选能力 · {design.modules.length} / 4 点</legend>
        {modules.map((k) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={design.modules.includes(k)}
              onChange={() => update({ ...design, modules: toggle(design.modules, k) })}
            />
            {k}
          </label>
        ))}
      </fieldset>
      <fieldset className="act-settings">
        <legend>授予应用的权限</legend>
        {rights.map((k) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={design.rights.includes(k)}
              onChange={() => update({ ...design, rights: toggle(design.rights, k) })}
            />
            {k}
          </label>
        ))}
      </fieldset>
      <p>
        <b>按你决定的顺序添加步骤</b>
      </p>
      <div className="g-buttons">
        {sequence.map((k) => (
          <button
            type="button"
            key={k}
            disabled={design.sequence.includes(k)}
            onClick={() => update({ ...design, sequence: [...design.sequence, k] })}
          >
            {k}
          </button>
        ))}
        <button
          type="button"
          disabled={!design.sequence.length}
          onClick={() => update({ ...design, sequence: design.sequence.slice(0, -1) })}
        >
          撤回末步
        </button>
      </div>
      <p className="act-ticket" aria-live="polite">
        {design.sequence.join(' → ') || '还没安排办理步骤'}
      </p>
      <div className="g-buttons">
        <button
          type="button"
          className="act-main"
          onClick={() => {
            clear()
            test(true)
          }}
        >
          运行样例
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={() => {
            interrupt(true)
            resolve(undefined)
          }}
        >
          注入故障
        </button>
        <button type="button" onClick={() => update(blankRenewal)}>
          清空练习
        </button>
        <button
          type="button"
          aria-expanded={openedHint}
          onClick={() => {
            if (!openedHint && !hintUsed && !saved) {
              used(true)
              save('0.06', { appliedHint: true })
            }
            reveal(!openedHint)
          }}
        >
          {openedHint ? '收起线索' : '借一条线索'}
        </button>
      </div>
      {openedHint && (
        <p className="act-ticket">
          先核对书是谁借的，再看是否能续。把新期限交给读者确认后才有写入条件。回信丢了，靠什么把这次请求和馆方记录配对？
        </p>
      )}
      <div id="industry-result" role="status">
        <strong>
          {outcome?.ok
            ? '通过续借验收'
            : fault
              ? '故障 · 待核对'
              : ready
                ? '基础样例通过'
                : tested
                  ? '需要调整'
                  : '待运行'}
        </strong>
        <p>
          {outcome?.detail ??
            (fault
              ? '馆方处理了 B17，但回信丢失。助手只知道请求超时，怎么查清实际结果？'
              : ready
                ? '再注入一次回执丢失故障，验证能否安全恢复。'
                : tested
                  ? '第一处失败 · ' + checks.find((c) => !c.ok)?.detail
                  : '选好能力和权限，排好流程，再检查正常与例外情况。')}
        </p>
      </div>
      {fault && (
        <>
          <p>助手记录 · {renew(design, '本人首次续借', true).path.join(' → ')} → 等待超时</p>
          <div className="g-buttons">
            {remedies.map((r) => (
              <button
                type="button"
                key={r}
                aria-pressed={remedy === r}
                disabled={!!outcome?.ok}
                onClick={() => finish(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </>
      )}
      {tested && (
        <>
          <ul className="act-results">
            {checks.map((c) => (
              <li key={c.title} data-ok={c.ok}>
                <b>
                  {c.ok ? '✓ 通过' : '待修'} · {c.title}
                </b>
                <p>{c.detail}</p>
              </li>
            ))}
          </ul>
          <div className="g-buttons">
            <button type="button" onClick={report}>
              下载续借报告
            </button>
          </div>
        </>
      )}
      <p className="act-note">
        {saved === false
          ? '浏览器存储不可用，本次完成未保存。'
          : saved
            ? hintUsed
              ? '已借提示完成。'
              : '已记录独立完成。'
            : hintUsed
              ? '借提示练习中。'
              : '通过后单独记录。'}
        本页只模拟一条借阅记录，馆方支持按原号查询。离开页面前可下载报告，刷新后从空白开始，原毕业作品不变。
      </p>
    </div>
  )
}
