type Card = {
  title: string
  en: string
  names: string[]
  brief: string
  steps: string[]
  path: string
  related: { path: string; name: string }[]
}
export async function mountGloss() {
  const pop = document.querySelector<HTMLElement>('#explain')
  if (!pop || !pop.showPopover) return
  let words: Card[]
  try {
    const res = await fetch('/terms.json')
    if (!res.ok) return
    words = await res.json()
  } catch {
    return
  }
  const aliases = new Map<string, Card>()
  for (const entry of words) {
    for (const key of entry.names) {
      if (
        /^[a-z]+$/.test(key) &&
        key !== entry.en.toLowerCase() &&
        ![
          'agent',
          'harness',
          'prompt',
          'context',
          'rag',
          'mcp',
          'skill',
          'llm',
          'tool',
          'workflow',
          'memory',
          'token',
        ].includes(key)
      )
        continue
      aliases.set(key.toLowerCase(), entry)
    }
  }
  const escape = (t: string) => t.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')
  const pattern = new RegExp(
    [...aliases.keys()]
      .sort((a, b) => b.length - a.length)
      .map(
        (s) =>
          (/^[a-z]/.test(s) ? '(?<![a-z0-9_])' : '') +
          escape(s) +
          (/[a-z0-9]$/.test(s) ? '(?![a-z0-9_])' : ''),
      )
      .join('|'),
    'gi',
  )
  const close = pop.querySelector('button')!
  let owner: HTMLButtonElement | undefined,
    locked = false,
    timeout = 0
  function hide() {
    clearTimeout(timeout)
    pop!.hidePopover()
    owner?.setAttribute('aria-expanded', 'false')
    locked = false
  }
  function dismiss() {
    hide()
    owner?.focus({ preventScroll: true })
  }
  function delay() {
    if (!locked) timeout = window.setTimeout(hide, 220)
  }
  pop.onpointerenter = () => clearTimeout(timeout)
  pop.onpointerleave = delay
  pop.addEventListener('focusin', () => {
    locked = true
    clearTimeout(timeout)
  })
  close.onclick = dismiss
  pop.addEventListener('toggle', () => {
    if (!pop.matches(':popover-open')) {
      owner?.setAttribute('aria-expanded', 'false')
      locked = false
    }
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pop.matches(':popover-open')) {
      e.preventDefault()
      if (locked) dismiss()
      else hide()
    }
  })
  function place() {
    if (!owner || !pop!.matches(':popover-open')) return
    const r = owner.getBoundingClientRect(),
      w = pop!.offsetWidth,
      h = pop!.offsetHeight
    pop!.style.left =
      Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px'
    pop!.style.top =
      Math.max(
        12,
        innerWidth <= 540
          ? innerHeight - h - 12
          : r.bottom + 10 + h < innerHeight - 12
            ? r.bottom + 10
            : r.top - h - 10,
      ) + 'px'
  }
  window.addEventListener('resize', place)
  window.addEventListener(
    'scroll',
    () => {
      if (!pop.matches(':popover-open')) return
      if (locked) place()
      else hide()
    },
    { passive: true },
  )
  function open(btn: HTMLButtonElement, w: Card, pin: boolean) {
    clearTimeout(timeout)
    if (locked && !pin) return
    if (owner === btn && locked && pin && pop!.matches(':popover-open')) {
      dismiss()
      return
    }
    owner?.setAttribute('aria-expanded', 'false')
    owner = btn
    locked = pin
    pop!.querySelector('strong')!.textContent = w.title
    pop!.querySelector('small')!.textContent = w.en
    pop!.querySelector('p')!.textContent = w.brief
    pop!.querySelector('ol')!.replaceChildren(
      ...w.steps.map((s) => {
        const li = document.createElement('li')
        li.textContent = s
        return li
      }),
    )
    pop!.querySelector('div')!.replaceChildren(
      ...[{ path: w.path, name: '深入了解 →' }, ...w.related].map((r) => {
        const a = document.createElement('a')
        a.href = r.path
        a.textContent = r.name
        return a
      }),
    )
    btn.setAttribute('aria-expanded', 'true')
    if (!pop!.matches(':popover-open')) pop!.showPopover()
    pop!.scrollTop = 0
    place()
    if (pin) close.focus({ preventScroll: true })
  }
  const seen = new Set<string>()
  for (const p of document.querySelectorAll<HTMLElement>(
    'article.prose p,article.prose li,[data-explain] p',
  )) {
    if (p.closest('a,button,code,pre,section[id^=lab-],.challenge,.boxlab,table')) continue
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT)
    const leaves: Text[] = []
    while (walker.nextNode()) leaves.push(walker.currentNode as Text)
    for (const node of leaves) {
      if (node.parentElement?.closest('a,button,code,pre,kbd,svg,math')) continue
      const s = node.data,
        fragment = document.createDocumentFragment()
      let last = 0
      for (const match of s.matchAll(pattern)) {
        const w = aliases.get(match[0].toLowerCase())!
        if (!w || seen.has(w.path) || match[0] === 'React') continue
        seen.add(w.path)
        const btn = document.createElement('button')
        btn.className = 'g-term'
        btn.type = 'button'
        btn.textContent = match[0]
        btn.setAttribute('aria-controls', 'explain')
        btn.setAttribute('aria-expanded', 'false')
        btn.onclick = () => open(btn, w, true)
        btn.onpointerenter = (e) => {
          if (e.pointerType === 'mouse') open(btn, w, false)
        }
        btn.onpointerleave = delay
        fragment.append(s.slice(last, match.index), btn)
        last = match.index + match[0].length
      }
      if (last) {
        fragment.append(s.slice(last))
        node.replaceWith(fragment)
      }
    }
  }
  document.documentElement.dataset.gloss = String(seen.size)
}
