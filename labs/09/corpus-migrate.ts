import { scan, type Entry } from '../04/vector.ts'
import { model } from '../04/bge.ts'

export const previous = model + '/cls/float32'
export const next = 'simulated/reversed-coordinates/v2'
export type Representation = { space: string; vector: number[] }
export type Index = { space: string; rows: Entry[] }
export function simulate(input: Representation): Representation {
  if (input.space !== previous) throw new Error('只模拟从原版迁移')
  return { space: next, vector: [...input.vector].reverse() }
}
export function neighbors(index: Index, q: Representation) {
  if (index.space !== q.space) throw new Error('编码版本错配，停止查询')
  return scan(index.rows, q.vector, 3)
}
export function build(space: string, rows: (Representation & { id: string })[]): Index {
  if (
    !rows.length ||
    rows.some(
      (d) => d.space !== space || d.vector.length !== 512 || !d.vector.every(Number.isFinite),
    )
  )
    throw new Error('新索引包含异构或无效向量')
  if (new Set(rows.map((d) => d.id)).size !== rows.length) throw new Error('来源重复')
  return { space, rows: rows.map(({ id, vector }) => ({ id, vector })) }
}
