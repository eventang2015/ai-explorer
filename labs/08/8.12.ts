import { heldOut } from './cases.ts'
import { manifest, routeReport, runCases } from './suite.ts'

export default async function run() {
  const environment = await manifest()
  const fixed = await runCases(heldOut, 'large', 'v1')
  const routed = await runCases(heldOut, 'route', 'v1')
  await routeReport('8.12', fixed, routed, environment)
}
