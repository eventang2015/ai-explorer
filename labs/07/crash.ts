import { DatabaseSync } from 'node:sqlite'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
export type Point = 'waiting' | 'before' | 'after'
export function checkpoint(dir: string, point: Point) {
  const db = new DatabaseSync(join(dir, 'workflow.db'))
  db.exec(
    'CREATE TABLE IF NOT EXISTS flow(execution TEXT PRIMARY KEY, request TEXT UNIQUE, state TEXT, version INT)',
  )
  db.prepare('INSERT INTO flow VALUES (?,?,?,1)').run(
    'T-' + point,
    'E-' + point,
    point === 'waiting' ? '待审批' : '执行中',
  )
  db.close()
}
function openShop(dir: string) {
  const shop = new DatabaseSync(join(dir, 'tickets.db'))
  shop.exec('CREATE TABLE IF NOT EXISTS tickets(request TEXT PRIMARY KEY,receipt TEXT UNIQUE)')
  return shop
}
export function accept(dir: string, key: string) {
  const shop = openShop(dir)
  try {
    shop.prepare('INSERT INTO tickets VALUES (?,?) ON CONFLICT(request) DO NOTHING').run(key, 'R-' + key)
  } finally {
    shop.close()
  }
}
export function inspect(dir: string, point: Point, recover = false) {
  const db = new DatabaseSync(join(dir, 'workflow.db')),
    shop = openShop(dir)
  try {
    const row = db.prepare('SELECT * FROM flow WHERE execution=?').get('T-' + point)!
    const before = row.state,
      key = String(row.request)
    let state = before,
      action = '保留现场'
    const lookup = () =>
      shop.prepare('SELECT receipt FROM tickets WHERE request=?').get(key)?.receipt ?? null
    let receipt = null
    if (recover && before === '执行中') {
      receipt = lookup()
      action = receipt ? '查回原回执' : '查无记录，同号重投'
      if (!receipt) {
        accept(dir, key)
        receipt = lookup()
      }
      state = receipt ? '已完成' : '结果未知'
      db.prepare('UPDATE flow SET state=? WHERE execution=? AND state=?').run(
        state,
        row.execution,
        before,
      )
    } else if (recover) action = before === '待审批' ? '等待审批' : '跳过已完成'
    const count = shop.prepare('SELECT COUNT(*) AS n FROM tickets WHERE request=?').get(key)!.n
    return { ...row, point, before, state, action, receipt, count }
  } finally {
    db.close()
    shop.close()
  }
}
export function simulate(points: Point[]) {
  mkdirSync('runs', { recursive: true })
  const dir = mkdtempSync(join('runs', 'replay-'))
  const rows = points.map((point) => {
    const p = spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./worker.ts', import.meta.url)), dir, point],
      { encoding: 'utf8', timeout: 15000 },
    )
    assert.equal(p.status, 73, p.stderr || '子进程未在预设位置退出')
    return { ...inspect(dir, point), exit: p.status }
  })
  return { dir, rows }
}
