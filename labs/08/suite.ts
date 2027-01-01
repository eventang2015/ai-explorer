import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { describe } from '../shared/model.ts'
import { save } from '../shared/report.ts'
import { dev, heldOut, version, type Scenario } from './cases.ts'
import { task, limits, revisions, type Result, type Policy, type Revision } from './gateway.ts'
import { evaluate } from './score.ts'

export async function manifest() {
  const services = [await describe('small'), await describe('large')]
  if (services[0].model === services[1].model) throw Error('请为两款模型使用不同别名。')
  const hash = createHash('sha256')
  for (const path of ['./cases.ts', './gateway.ts', './score.ts', '../shared/model.ts', '../shared/stream.ts']) {
    hash.update(await readFile(new URL(path, import.meta.url)))
  }
  return { version, code: hash.digest('hex'), services, limits, revisions }
}

export async function runCases(cases: Scenario[], policy: Policy, revision: Revision) {
  const results = []
  for (const item of cases) {
    const result = await task(item, policy, revision)
    results.push(result)
    console.log(policy, revision, item.id, result.decision.why, result.attempts.length, result.outcome?.state ?? '失败')
  }
  return results
}

export function compare(cases: Scenario[], a: Result[], b: Result[]) {
  const first = evaluate(cases, a)
  const second = evaluate(cases, b)
  const changed = first.rows.flatMap((row, i) => {
    const next = second.rows[i]
    if (row.pass === next.pass) return []
    return [{ id: row.test.id, before: row.verdict, after: next.verdict, regression: !next.pass }]
  })
  return { first, second, changed }
}

export async function routeReport(id: '8.07' | '8.12', fixed: Result[], routed: Result[],
  environment: Awaited<ReturnType<typeof manifest>>) {
  const pair = compare(id === '8.07' ? dev : heldOut, fixed, routed)
  console.table([pair.first.summary, pair.second.summary])
  console.table(pair.first.groups)
  console.table(pair.second.groups)
  await save(id, {
    environment, ...pair,
    note: '固定大模型与按任务分流，均使用 v1。只测合成题。门店检索采用本地名称匹配，工具和审批用内存夹具，权限与恢复不调用模型。',
  })
}

export async function previousRoute(environment: Awaited<ReturnType<typeof manifest>>) {
  try {
    const baseline = JSON.parse(await readFile('runs/8.12.json', 'utf8'))
    if (JSON.stringify(baseline.environment) === JSON.stringify(environment)) {
      const rows: Result[] = baseline.second.rows.map((r: { result: Result }) => r.result)
      if (rows.length === heldOut.length && rows.every((r, i) => r?.id === heldOut[i].id
        && r.revision === 'v1' && r.policy === 'route')) return rows
    }
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
  }
  return null
}

export async function regressionReport(development: ReturnType<typeof compare>, a: Result[], b: Result[],
  environment: Awaited<ReturnType<typeof manifest>>, source: string) {
  const locked = development.second.summary.passed > development.first.summary.passed ? 'v2' : 'v1'
  const pair = compare(heldOut, a, b)
  console.log('开发集选择', locked)
  console.table(pair.changed)
  await save('8.13', { environment, development, locked, source, ...pair,
    note: '两组均按任务路由，提示从 v1 改到 v2。相同路由规则下升级次数可以变化。保留题不参与版本选择。' })
}
