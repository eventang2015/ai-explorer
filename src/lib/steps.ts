import { read, save } from './learn'

// Preserve the original nodes so a slider, a typed answer or a pending calculation
// survives switching between a reading step, the full article and a deep link.
export function mountSteps(article: HTMLElement, id: string, query: URLSearchParams) {
  const tools = document.querySelector<HTMLElement>('.step-tools')!
  const controls = document.querySelector<HTMLElement>('.step-advance')!
  const split = tools.querySelector<HTMLButtonElement>('#by-step')!
  const all = tools.querySelector<HTMLButtonElement>('#all-steps')!
  const prev = controls.querySelector<HTMLButtonElement>('#prev-step')!
  const next = controls.querySelector<HTMLButtonElement>('#next-step')!
  const status = tools.querySelector('span')!
  const headings = [...article.querySelectorAll<HTMLElement>(':scope > h2')]
  if (headings.length < 2) return
  const intro = id === '1.01' && headings.length === 12
  const starts = intro ? [0, 1, 2, 4, 5, 6, 9] : headings.map((_, i) => i)
  const names = intro
    ? [
        '读懂工单',
        '试试关键词',
        '把文字变成数字',
        '手算一次投票',
        '训练与改进',
        '解释为什么会错',
        '测验与迁移',
      ]
    : headings.map((h) => h.textContent || '')
  const groups: Element[][] = starts.map(() => [])
  let g = 0
  for (const node of article.children) {
    const index = starts.indexOf(headings.indexOf(node as HTMLElement))
    if (index >= 0) g = index
    groups[g].push(node)
  }
  let current = 0,
    active = false
  const path =
    query.get('path') === 'principles' &&
    document.querySelector('.columns')?.getAttribute('data-kind') === '网页'
  if (path) {
    document.querySelectorAll<HTMLElement>('[data-route]').forEach((el) => (el.hidden = false))
    document.querySelector<HTMLElement>('[data-system]')!.hidden = true
  }
  const groupOf = (el: Element) => groups.findIndex((nodes) => nodes.some((n) => n.contains(el)))
  function render(index: number, enable = true, move = true) {
    current = Math.max(0, Math.min(starts.length - 1, index))
    active = enable
    groups.forEach((nodes, i) =>
      nodes.forEach((n) => n.classList.toggle('other-step', active && i !== current)),
    )
    controls.hidden = !active
    split.setAttribute('aria-pressed', String(active))
    all.setAttribute('aria-pressed', String(!active))
    prev.disabled = current === 0
    next.textContent =
      current + 1 < groups.length ? '下一步 · ' + names[current + 1] : '写下实验结果 →'
    status.textContent = active
      ? '第 ' + (current + 1) + ' / ' + groups.length + ' 步　' + names[current]
      : ''
    if (move) {
      const url = new URL(location.href)
      url.hash = ''
      if (active) url.searchParams.set('steps', '')
      else url.searchParams.delete('steps')
      history.replaceState(null, '', url)
      tools.focus({ preventScroll: true })
      tools.scrollIntoView()
    }
  }
  function jumpToHash() {
    if (!location.hash) return
    let el
    try {
      el = document.getElementById(decodeURIComponent(location.hash.slice(1)))
    } catch {
      return
    }
    if (!el) return
    const n = groupOf(el)
    if (active && n >= 0) render(n, true, false)
    requestAnimationFrame(() => el.scrollIntoView())
  }
  tools.hidden = false
  tools.tabIndex = -1
  const prior = read(id)
  const resume = query.has('resume')
  render(
    resume ? (prior.step ?? 0) : 0,
    !query.has('expand') && (query.has('steps') || (resume && prior.step !== undefined)),
    false,
  )
  split.onclick = () => render(current)
  all.onclick = () => render(current, false)
  prev.onclick = () => render(current - 1)
  next.onclick = () =>
    current + 1 === groups.length
      ? document.querySelector<HTMLElement>('#notes textarea')!.focus()
      : render(current + 1)
  // Repeated clicks on the same fragment do not emit hashchange.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest('a')
    if (active && a?.getAttribute('href')?.startsWith('#') && a.hash === location.hash) jumpToHash()
  })
  window.addEventListener('hashchange', jumpToHash)
  jumpToHash()
  window.addEventListener('pagehide', () => {
    if (!query.has('expand'))
      save(id, {
        step: active ? current : undefined,
        principles: path || undefined,
        scroll: window.scrollY,
      })
  })
}
