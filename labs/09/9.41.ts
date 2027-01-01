import pg from 'pg'
import { randomUUID } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { save } from '../shared/report.ts'
export default async function run() {
  if (!process.env.EXPLORER_PG_PASSWORD) {
    console.log('预览 · 使用专用回环 PostgreSQL，先阅读 labs/09/README.md。尚未连接。')
    return
  }
  const connect = () =>
    new pg.Client({
      host: '127.0.0.1',
      port: 15439,
      user: 'explorer',
      database: 'explorer',
      password: process.env.EXPLORER_PG_PASSWORD,
      connectionTimeoutMillis: 3000,
      statement_timeout: 6000,
    })
  const a = connect(),
    b = connect(),
    table = 'quota_' + randomUUID().replaceAll('-', '')
  try {
    await Promise.all([a.connect(), b.connect()])
    await a.query(
      'CREATE TABLE ' + table + ' (id integer PRIMARY KEY, balance integer CHECK(balance>=0))',
    )
    try {
      await a.query('INSERT INTO ' + table + ' VALUES (1,8)')
      await Promise.all([a, b].map((c) => c.query('BEGIN ISOLATION LEVEL READ COMMITTED')))
      const seen = await Promise.all(
        [a, b].map(
          async (c) => (await c.query('SELECT pg_backend_pid() as pid,balance FROM ' + table)).rows[0],
        ),
      )
      const rows = await Promise.all(
        [a, b].map(async (c, i) => {
          const r = await c.query(
            'UPDATE ' + table + ' SET balance=balance-8 WHERE id=1 AND balance>=8 RETURNING balance',
          )
          await c.query('COMMIT')
          return { ...seen[i], result: r.rowCount ? '成功' : '额度冲突' }
        }),
      )
      const final = (await a.query('SELECT balance FROM ' + table)).rows[0].balance
      assert.notEqual(rows[0].pid, rows[1].pid)
      assert.equal(rows.filter((r) => r.result === '成功').length, 1)
      assert.equal(final, 0)
      console.log({ rows, final })
      await save('9.41', { rows, final })
    } finally {
      await Promise.allSettled([a, b].map((c) => c.query('ROLLBACK')))
      await a.query('DROP TABLE ' + table)
    }
  } finally {
    await Promise.allSettled([a.end(), b.end()])
  }
}
