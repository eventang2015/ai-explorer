export type Point = [number, number]
export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
export function compare(a: Point, b: Point) {
  const dot = a[0] * b[0] + a[1] * b[1]
  const scale = Math.hypot(...a) * Math.hypot(...b)
  return { distance: distance(a, b), dot, cosine: scale ? dot / scale : null }
}
export function polar(angle: number, length: number): Point {
  const radians = (angle * Math.PI) / 180
  return [length * Math.cos(radians), length * Math.sin(radians)]
}
export function winner(a: number | null, b: number | null, ascending = false) {
  if (a === null || b === null) return '无法比较'
  if (Math.abs(a - b) < 1e-10) return '并列'
  return (ascending ? a < b : a > b) ? 'A 在前' : 'B 在前'
}

export const nodes: Record<string, Point> = {
  A: [1, 6],
  B: [4, 4],
  C: [4, 1],
  D: [6, 5],
  E: [9, 1],
  F: [8, 3],
}
export const defaultQuery: Point = [8, 2]
export const ids = Object.keys(nodes)
export function order(origin: Point, items = ids) {
  return items
    .map((id) => ({ id, d: distance(nodes[id], origin) }))
    .sort((a, b) => a.d - b.d || a.id.localeCompare(b.id))
}
export function scanFrames(q: Point, k: number) {
  return Array.from({ length: ids.length + 1 }, (_, i) => {
    const visited = ids.slice(0, i)
    const best = order(q, visited).slice(0, k)
    const previous = order(q, visited.slice(0, -1)).slice(0, k)
    return { visited, best, removed: previous.find((p) => !best.some((b) => p.id === b.id))?.id }
  })
}

// A hand-built, undirected two-level graph. The search follows the bounded
// nearest set + frontier convention of HNSW SEARCH-LAYER, without index construction.
export const graph: Record<string, string[]>[] = [
  { A: ['B', 'C'], B: ['A', 'C', 'D'], C: ['A', 'B', 'E'], D: ['B'], E: ['C', 'F'], F: ['E'] },
  { A: ['B'], B: ['A'] },
]
export function graphSearch(q: Point, ef: number) {
  let entry = 'A'
  const frames: {
    layer: number
    entry: string
    inspected: string
    seen: string[]
    kept: string[]
    frontier: string[]
    stop: boolean
  }[] = []
  for (const layer of [1, 0]) {
    const size = layer ? 1 : ef
    const seen = new Set([entry])
    let kept = [entry]
    let frontier = [entry]
    const score = (id: string) => distance(nodes[id], q)
    const sort = (list: string[]) => order(q, list).map((p) => p.id)
    const snapshot = (inspected: string, stop: boolean) =>
      frames.push({
        layer,
        entry,
        inspected,
        seen: [...seen],
        kept: [...kept],
        frontier: [...frontier],
        stop,
      })
    snapshot('', false)
    while (frontier.length) {
      const current = frontier.shift()!
      if (score(current) > score(kept[kept.length - 1])) break
      for (const id of graph[layer][current]) {
        if (seen.has(id)) continue
        seen.add(id)
        if (kept.length < size || score(id) < score(kept[kept.length - 1])) {
          kept = sort([...kept, id]).slice(0, size)
          frontier = sort([...frontier, id])
        }
      }
      snapshot(current, false)
    }
    snapshot('', true)
    entry = kept[0]
  }
  return frames
}
