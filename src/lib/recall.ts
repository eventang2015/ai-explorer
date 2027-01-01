import type { Progress } from './learn'
export const gaps = [1, 3, 7]
const day = 86400000
export function repeat(r: Progress, ok: boolean, now = Date.now()): Progress {
  const stage = r.recallStep ?? 0
  if (ok && r.nextRecall && r.nextRecall > now) return {}
  const n = ok ? Math.min(3, stage + 1) : 0
  return { recallStep: n, missedRecall: !ok, nextRecall: n === 3 ? 0 : now + gaps[n] * day }
}
export function isDue(r: Progress, now = Date.now()) {
  return !!r.nextRecall && r.nextRecall <= now
}
export function needsWork(r: Progress) {
  if (r.quiz === false) return '再核对原理'
  if (r.transfer === false) return '换场景判断'
  if (r.solo === false || r.recap === false) return '重看错题'
  if (r.missedRecall) return '上次没想起'
  if (r.unknown && !r.unknownHint) return ''
  if (r.unknownHint || r.appliedHint || r.soloHint || r.recapHint) return '试一次不看提示'
  if (r.unknownTries || r.soloFirst === false) return '换样本复查'
  return ''
}
