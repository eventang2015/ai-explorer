import { dev, heldOut } from './cases.ts'
import { compare, manifest, previousRoute, regressionReport, runCases } from './suite.ts'

export default async function run() {
  const environment = await manifest()
  const a = await runCases(dev, 'route', 'v1')
  const b = await runCases(dev, 'route', 'v2')
  const development = compare(dev, a, b)
  console.log('开发集新增错题', development.changed.filter(c => c.regression))
  console.log('冻结选择', development.second.summary.passed > development.first.summary.passed ? 'v2' : 'v1')
  const baseline = await previousRoute(environment)
  const original = baseline ?? await runCases(heldOut, 'route', 'v1')
  const candidate = await runCases(heldOut, 'route', 'v2')
  await regressionReport(development, original, candidate, environment, baseline ? 'runs/8.12.json' : '本次重新运行')
}
