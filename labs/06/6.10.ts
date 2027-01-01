import { loop } from './loop.ts'
import { query } from './registry.ts'
export default async function run() {
  for (const [sequence, cap] of [
    [['order'], 4],
    [['order', 'shipping'], 4],
    [['order', 'shipping', 'refund'], 2],
  ] as const) {
    const result = await loop(async (i) => query(sequence[i % sequence.length]), cap)
    console.dir(result, { depth: null })
  }
}
