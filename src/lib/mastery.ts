import type { Progress } from './learn'
type Topic = 'solo' | 'recap'
export function markAnswer(old: Progress, key: Topic, ok: boolean, used: boolean): Progress {
  const tries = key === 'solo' ? 'soloTries' : 'recapTries'
  const hint = key === 'solo' ? 'soloHint' : 'recapHint'
  const first = key === 'solo' ? 'soloFirst' : 'recapFirst'
  const assisted = used || !!old[hint]
  const n = old[tries] ?? (old[key] == null ? 0 : 1)
  return {
    [key]: ok,
    [hint]: assisted,
    [first]: old[first] ?? (n === 0 && ok && !assisted),
    [tries]: Math.min(n + 1, 1000000),
  }
}
export function outcome(r: Progress, key: Topic = 'solo') {
  const n = key === 'solo' ? r.soloTries : r.recapTries
  const first = key === 'solo' ? r.soloFirst : r.recapFirst
  const hint = key === 'solo' ? r.soloHint : r.recapHint
  if (r[key] === false) return hint ? '上次未通过 · 已借提示' : '上次未通过'
  if (r[key] !== true) return hint ? '已借提示，待作答' : '待尝试'
  if (hint) return '已借提示通过'
  if (!n) return '旧版通过'
  return first ? '首次答对' : '重试通过'
}
export function revisit(r: Progress) {
  if (r.operated === false) return '#task'
  if (r.quiz === false) return '#check'
  if (r.transfer === false) return '#transfer'
  if (r.solo === false) return '#solo'
  if (r.recap === false) return '#review-stop'
  if (!r.applied && (r.soloHint || r.soloFirst === false || r.appliedHint)) return '#applied'
  if (r.appliedHint && r.applied) return '#applied'
  return ''
}
