import { dev } from './cases.ts'
import { manifest, routeReport, runCases } from './suite.ts'

export default async function run() {
  const environment = await manifest()
  const fixed = await runCases(dev, 'large', 'v1')
  const routed = await runCases(dev, 'route', 'v1')
  await routeReport('8.07', fixed, routed, environment)
}
