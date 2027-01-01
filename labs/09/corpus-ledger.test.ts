import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { PGlite } from '@electric-sql/pglite'
import { initialize, library, question, resolve, revisions } from './corpus-library.ts'
import { build, neighbors, next, previous, simulate } from './corpus-migrate.ts'
import { codeBlocks } from './corpus-code.ts'
import { init, ledger } from './ledger-usage.ts'

test('PGlite 按门店和版本还原原句，重建清除已删除来源', async () => {
  const db = new PGlite()
  try {
    await initialize(db, [...revisions, { tenant: 'A', version: 3, body: '📦到货\n请拍面单' }])
    assert.equal((await resolve(db, 'A', 'A/S10-P@3#2'))?.passage, '请拍面单')
    assert.equal(await resolve(db, 'B', 'A/S10-P@3#2'), null)
    const store = library(db)
    await store.rebuild()
    await store.search('A', question)
    assert.ok((await store.search('A', question)).cached)
    const other = await store.search('B', question)
    assert.ok(!other.cached && other.hits.length > 0 && other.hits.every((d) => d.tenant === 'B'))
    await store.rebuild({ tenant: 'A', version: 1 })
    assert.equal(await resolve(db, 'A', 'A/S10-P@1#2'), null)
    const fresh = await store.search('A', question)
    assert.ok(!fresh.cached && fresh.hits.length > 0 && fresh.hits.every((d) => d.version !== 1))
    await store.rebuild()
    assert.deepEqual((await store.search('A', question)).hits, fresh.hits)
  } finally {
    await db.close()
  }
})

test('模拟编码迁移，同维度也必须拒绝错配', () => {
  const original = { space: previous, vector: [1, ...Array(511).fill(0)] }
  const newer = simulate(original)
  const index = build(next, [{ id: 'A', ...newer }])
  assert.notDeepEqual(newer.vector, original.vector)
  assert.throws(() => neighbors(index, original), /错配/)
  assert.equal(neighbors(index, newer)[0].score, 1)
  assert.throws(() => build(next, [{ id: 'A', ...original }]))
})

test('教学代码只从白名单读取，可定位回执分支', () => {
  const blocks = codeBlocks()
  assert.deepEqual([...new Set(blocks.map((d) => d.file))].sort(), [
    'loop.ts',
    'policy.ts',
    'registry.ts',
  ])
  const perform = blocks.find((d) => d.id === 'registry.ts#perform')
  assert.ok(perform && perform.firstLine < perform.lastLine)
  assert.match(perform.text, /receipts\.has\(requestId\)/)
  assert.equal(blocks.length, new Set(blocks.map((d) => d.id)).size)
})

test('单库顺序回放，已预留未回执时不能重复消费或提前释放', async () => {
  const db = new PGlite()
  try {
    await init(db)
    const ops = ledger(db)
    await assert.rejects(ops.reserve('A', -1))
    assert.equal(await ops.reserve('A', 70), '预留成功')
    assert.equal(await ops.reserve('A', 70), '重复预留')
    assert.equal(await ops.reserve('A', 60), '编号冲突')
    assert.equal(await ops.uncertain('A'), '待核对')
    assert.equal(await ops.reserve('B', 40), '余额不足')
    assert.equal(await ops.settle('A', 'r1', 71), '超过预留，转人工')
    assert.deepEqual(await ops.balance(), { free: 30, held: 70, spent: 0 })
    assert.equal(await ops.settle('A', 'r1', 45), '已结算')
    assert.equal(await ops.settle('A', 'r1', 45), '重复回执')
    assert.equal(await ops.settle('A', 'r1', 46), '回执冲突')
    assert.equal(await ops.reserve('B', 40), '预留成功')
    assert.equal(await ops.settle('B', 'r1', 30), '回执冲突')
    assert.equal(await ops.settle('B', 'r2', 30), '已结算')
    assert.deepEqual(await ops.balance(), { free: 25, held: 0, spent: 75 })
    assert.equal((await db.query('SELECT * FROM usage_events')).rows.length, 5)
  } finally {
    await db.close()
  }
})
