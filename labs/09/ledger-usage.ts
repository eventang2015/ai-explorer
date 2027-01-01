import type { PGlite } from '@electric-sql/pglite'
type Task = {
  id: string
  cap: number
  state: 'held' | 'pending' | 'settled'
  used: number | null
  receipt: string | null
}
function units(n: number) {
  if (!Number.isSafeInteger(n) || n < 0) throw new Error('用量须为非负整数')
}
export async function init(db: PGlite) {
  await db.exec(`
    DROP TABLE IF EXISTS usage_events,usage_tasks,usage_budget;
    CREATE TABLE usage_budget(slot int PRIMARY KEY CHECK(slot=1),free int CHECK(free>=0),
      held int CHECK(held>=0),spent int CHECK(spent>=0),CHECK(free+held+spent=100));
    INSERT INTO usage_budget VALUES (1,100,0,0);
    CREATE TABLE usage_tasks(id text PRIMARY KEY,cap int CHECK(cap>0),
      state text CHECK(state IN ('held','pending','settled')),used int,receipt text UNIQUE);
    CREATE TABLE usage_events(seq serial PRIMARY KEY,id text REFERENCES usage_tasks,
      event text,delta_free int,delta_held int,delta_spent int,UNIQUE(id,event));`)
}

export function ledger(db: PGlite) {
  async function reserve(id: string, cap: number) {
    units(cap)
    if (cap === 0) throw new Error('预留上限必须大于零')
    return db.transaction(async (tx) => {
      const prior = (await tx.query<Task>('SELECT * FROM usage_tasks WHERE id=$1 FOR UPDATE', [id]))
        .rows[0]
      if (prior) return prior.cap === cap ? '重复预留' : '编号冲突'
      const update = await tx.query(
        'UPDATE usage_budget SET free=free-$1,held=held+$1 WHERE free>=$1 RETURNING free',
        [cap],
      )
      if (!update.rows.length) return '余额不足'
      await tx.query("INSERT INTO usage_tasks(id,cap,state) VALUES($1,$2,'held')", [id, cap])
      await tx.query(
        "INSERT INTO usage_events(id,event,delta_free,delta_held,delta_spent) VALUES($1,'hold',-$2::int,$2,0)",
        [id, cap],
      )
      return '预留成功'
    })
  }
  async function uncertain(id: string) {
    return db.transaction(async (tx) => {
      const changed = await tx.query(
        "UPDATE usage_tasks SET state='pending' WHERE id=$1 AND state='held' RETURNING id",
        [id],
      )
      if (!changed.rows.length) return '状态未变'
      await tx.query(
        "INSERT INTO usage_events(id,event,delta_free,delta_held,delta_spent) VALUES($1,'pending',0,0,0)",
        [id],
      )
      return '待核对'
    })
  }
  async function settle(id: string, receipt: string, used: number) {
    units(used)
    if (!receipt.trim()) throw new Error('回执不能为空')
    return db.transaction(async (tx) => {
      const task = (await tx.query<Task>('SELECT * FROM usage_tasks WHERE id=$1 FOR UPDATE', [id]))
        .rows[0]
      if (!task) return '缺少预留'
      if (task.state === 'settled')
        return task.receipt === receipt && task.used === used ? '重复回执' : '回执冲突'
      if (used > task.cap) return '超过预留，转人工'
      if ((await tx.query('SELECT id FROM usage_tasks WHERE receipt=$1', [receipt])).rows.length)
        return '回执冲突'
      const returned = task.cap - used
      await tx.query('UPDATE usage_budget SET free=free+$1,held=held-$2,spent=spent+$3', [
        returned,
        task.cap,
        used,
      ])
      await tx.query("UPDATE usage_tasks SET state='settled',used=$2,receipt=$3 WHERE id=$1", [
        id,
        used,
        receipt,
      ])
      await tx.query(
        "INSERT INTO usage_events(id,event,delta_free,delta_held,delta_spent) VALUES($1,'settle',$2,-$3::int,$4)",
        [id, returned, task.cap, used],
      )
      return '已结算'
    })
  }
  async function balance() {
    return (
      await db.query<{ free: number; held: number; spent: number }>(
        'SELECT free,held,spent FROM usage_budget',
      )
    ).rows[0]
  }
  return { reserve, uncertain, settle, balance }
}
