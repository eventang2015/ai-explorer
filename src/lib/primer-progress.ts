import type { Progress } from './learn'

export const dimensions = [
  ['operated', '动手', '#task'],
  ['quiz', '理解', '#check'],
  ['transfer', '换场景', '#transfer'],
] as const

export const complete = (row: Progress) => dimensions.every(([key]) => row[key] === true)
export const attempted = (row: Progress) =>
  dimensions.some(([key]) => row[key] != null) || !!row.design

export function overview(rows: Progress[]) {
  const next = rows.findIndex((r) => !complete(r))
  const last = rows.reduce(
    (n, row, i) => ((row.visited ?? 0) > (rows[n]?.visited ?? 0) ? i : n),
    -1,
  )
  const counts = dimensions.map(([key]) => rows.filter((r) => r[key] === true).length)
  const started = rows.some(attempted)
  return {
    next,
    last,
    counts,
    finished: rows.filter(complete).length,
    label:
      next < 0
        ? '通识已完成 · 看学习地图'
        : (started ? '继续第 ' : '从第 ') + (next + 1) + (started ? ' 讲' : ' 讲开始'),
  }
}

// 按阅读顺序稳定排列，两个题组各半，四种答案配对各六讲。
const pairs = [
  'AB',
  'AA',
  'BB',
  'BA',
  'BB',
  'AB',
  'BA',
  'BA',
  'AA',
  'AB',
  'BB',
  'AA',
  'BA',
  'BB',
  'AB',
  'AA',
  'AA',
  'BA',
  'BB',
  'AB',
  'BA',
  'AB',
  'AA',
  'BB',
]
export const firstChoice = (index: number, transfer: boolean) =>
  pairs[index][transfer ? 1 : 0] === 'A'
