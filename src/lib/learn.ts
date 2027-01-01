export type Progress = {
  soloFirst?: boolean
  recapFirst?: boolean
  soloTries?: number
  recapTries?: number
  applied?: boolean
  appliedHint?: boolean
  diagnoses?: string[]
  solo?: boolean
  recap?: boolean
  soloHint?: boolean
  recapHint?: boolean
  operated?: boolean
  design?: string
  step?: number
  principles?: boolean
  quizChoice?: string
  transferChoice?: string
  predictChoice?: string
  predict?: boolean
  transfer?: boolean
  visited?: number
  reproduced?: boolean
  done?: boolean
  star?: boolean
  note?: string
  quiz?: boolean
  labs?: string[]
  scroll?: number
}
const key = (id: string) => 'ae-progress-' + id
export function read(id: string): Progress {
  try {
    return JSON.parse(localStorage.getItem(key(id)) || '{}') ?? {}
  } catch {
    return {}
  }
}
export function save(id: string, patch: Progress) {
  try {
    localStorage.setItem(key(id), JSON.stringify({ ...read(id), ...patch }))
    window.dispatchEvent(new CustomEvent('ae:update', { detail: id }))
    return true
  } catch {
    document.querySelector('#notice')?.removeAttribute('hidden')
    return false
  }
}
export const recordLab = (id: string, part: string) =>
  save(id, { labs: [...new Set([...(read(id).labs ?? []), part])] })
