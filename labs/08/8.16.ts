import { save } from '../shared/report.ts'

export function canary(fault: '错误' | '变慢' | '无') {
  const policy = { thresholdMs: 800, errors: 1, slow: 2, cohort: [3, 13, 23] }
  let active = true
  let slow = 0
  let errors = 0
  const rows = []
  for (let id = 1; id <= 30; id++) {
    const next = active && policy.cohort.includes(id)
    const elapsed = next && fault === '变慢' ? 950 : 240
    const failed = next && fault === '错误'
    if (failed) errors++
    if (next && elapsed > policy.thresholdMs) slow++
    const rollback = active && (errors >= policy.errors || slow >= policy.slow)
    if (rollback) active = false
    rows.push({ id, version: next ? '新版' : '旧版', elapsed, failed, errors, slow, rollback })
  }
  return { fault, policy, rows, switchedAt: rows.find(r => r.rollback)?.id ?? null }
}

export default async function run() {
  const groups = [canary('无'), canary('错误'), canary('变慢')]
  console.table(groups.map(g => ({ scenario: g.fault, switchedAt: g.switchedAt })))
  await save('8.16', { groups, note: '本地固定流量回放，不改变实际部署。毫秒与故障均为教学假设。' })
}
