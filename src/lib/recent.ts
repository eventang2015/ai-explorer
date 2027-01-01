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
  const [href, title] = choices[last]
  link.href = href || returnTo(last)
  link.querySelector('span')!.textContent = '继续' + title
  link.hidden = false
}
