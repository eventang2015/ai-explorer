import { save } from '../shared/report.ts'
export function race(check = true) {
  let lease = 0,
    generation = 0,
    value = '等待'
  return (['A', 'B', 'B', 'B', 'A'] as const).map((worker, i) => {
    const time = [0, 2, 5, 6, 7][i],
      op = i < 3 ? '领取' : '提交'
    const token = worker === 'A' ? 1 : 2
    const accepted = op === '领取' ? time >= lease : !check || (time < lease && token === generation)
    if (accepted && op === '领取') {
      lease = time + 5
      generation++
    }
    if (accepted && op === '提交') value = worker
    return {
      time,
      worker,
      op,
      generation,
      lease,
      token: op === '领取' && !accepted ? null : token,
      accepted,
      value,
    }
  })
}
export default async function run() {
  const checked = race(),
    unchecked = race(false)
  console.table(unchecked)
  console.table(checked)
  await save('7.12', { checked, unchecked })
}
