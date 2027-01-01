import type { ComponentType } from 'react'
import { Neuron, Gradient, Matrix } from './weights'
import { BPE, Semantic, Softmax } from './representation'
import { QKV, Heatmap } from './attention'
import { Generate, Sampling, Cache } from './generation'
import './lab.css'

const demos: Record<string, ComponentType> = {
  '1.02': Neuron,
  '1.03': Gradient,
  '1.04': Matrix,
  '1.05': BPE,
  '1.06': Semantic,
  '1.07': Softmax,
  '1.08': QKV,
  '1.09': Heatmap,
  '1.10': Generate,
  '1.11': Sampling,
  '1.12': Cache,
}

export default function StageOne({ id, expanded }: { id: string; expanded: boolean }) {
  const Experiment = demos[id]
  if (!Experiment) return null
  return (
    <div className="fxlab" data-expanded={expanded}>
      <Experiment key={id} />
    </div>
  )
}
