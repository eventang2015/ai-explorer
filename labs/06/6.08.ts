import { loop, suggest, tasks } from './loop.ts'
import { query } from './registry.ts'
import { save } from '../shared/report.ts'
export default async function run() {
  const fixed = await loop(async (step) => (step === 0 ? query('order') : null))
  const proposal = await suggest(tasks[0].text, 'large')
  const live = await loop(async (_step, previous) => (previous ? null : proposal.proposal))
  const pass = live.trace[0]?.proposal.name === 'order' && live.stop === '完成'
  console.dir({ fixed, proposal, live, pass }, { depth: null })
  await save('6.08', { fixed, proposal, live, pass })
}
