import { overview } from './primer-progress'
import { read } from './learn'
export function returnTo(id: string) {
  const state = read(id)
  return '/learn/' + id + '/?resume' + (state.principles ? '&path=principles' : '')
}
export function restoreLink(link: HTMLAnchorElement) {
  const choices: Record<string, [string, string]> = JSON.parse(link.dataset.choices!)
  let last = ''
  try {
    last = localStorage.getItem('ae-last') || ''
  } catch {}
  let time = 0
  for (const id of Object.keys(choices)) {
    const stamp = read(id).visited
    if (stamp && stamp > time) {
      time = stamp
      last = id
    }
  }
  if (!Object.hasOwn(choices, last)) return
  if (last.startsWith('0.') && link.id === 'start') {
    const ids = Object.keys(choices).filter((id) => id.startsWith('0.'))
    const { next, label } = overview(ids.map(read))
    link.href = next < 0 ? '/me/#map' : choices[ids[next]][0]
    link.querySelector('span')!.textContent = label
    return
  }
  const [href, title] = choices[last]
  link.href = href || returnTo(last)
  link.querySelector('span')!.textContent = (last.startsWith('0.') ? '上次浏览 · ' : '继续') + title
  link.hidden = false
}
