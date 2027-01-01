import type { ComponentType } from 'react'
import '../stage1/lab.css'
import { Angles, Nearest } from './geometry-view'
import { Inverted, BM25, RRF } from './rank-view'
import { Trace, Chunks, Missing, Conflict } from './evidence-view'
const labs: Record<string, ComponentType> = {
  '4.01': () => <Angles polarMode />,
  '4.02': Angles,
  '4.03': Nearest,
  '4.04': () => <Nearest network />,
  '4.05': Inverted,
  '4.06': BM25,
  '4.07': RRF,
  '5.01': Trace,
  '5.02': Chunks,
  '5.03': Missing,
  '5.04': Conflict,
}
export default function SearchLab({ id, expanded }: { id: string; expanded: boolean }) {
  const Demo = labs[id]
  return Demo ? (
    <div className="fxlab" data-expanded={expanded}>
      <Demo key={id} />
    </div>
  ) : null
}
