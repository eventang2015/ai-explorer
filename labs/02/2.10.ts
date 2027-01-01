import { collect } from './batch.ts'

export default async function run() {
  const { metrics } = await collect()
  console.dir(metrics, { depth: null })
}
