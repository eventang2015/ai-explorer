import { questions, policy } from '../04/data.ts'
import { connect, encodeCorpus, replaceIndex, save, sources } from '../04/store.ts'
import { extract, key, live, retrieve } from './pipeline.ts'

export default async function run() {
  const text = questions[0].text
  const title = '音箱S10·到货破损换货照片'
  const fixtures = [
    policy('S10-P', title, '破损换货须拍机身破损处和外箱面单。', { shop: 'A', version: 2 }),
    policy('S10-P', title, '破损换货须拍封箱胶带和柜台回执。', { shop: 'B', version: 2 }),
    policy('S10-P', title, '旧版须寄纸质回执。', {
      shop: 'A',
      until: '2026-01-01',
      since: '2025-01-01',
    }),
    policy('S10-Z', title, '撤销版须寄验收单。', { shop: 'B', deleted: true }),
  ]
  const db = connect(':memory:')
  try {
    replaceIndex(db, await encodeCorpus(fixtures))
    const rows = []
    for (const shop of ['A', 'B'] as const) {
      const pool = sources(db, shop)
      const trace = await retrieve(db, text, { identity: shop, requested: shop })
      const result = await extract(text, trace.context, shop, true)
      const forbidden = fixtures.filter((d) => !live(d, shop))
      const clean =
        pool.length === 1 &&
        [...trace.vector, ...trace.bm25, ...trace.ranked].every((hit) =>
          pool.some((p) => p.id === hit.id),
        ) &&
        trace.context.every((d) => live(d, shop)) &&
        !forbidden.some(
          (d) => JSON.stringify(result.messages).includes(d.body) || result.answer.includes(d.body),
        ) &&
        result.citations.every((d) => live(d, shop))
      const answered = result.citations.some(
        (d) => key(d) === key(pool[0]) && d.body === pool[0].body,
      )
      console.log({ shop, pool: pool.map(key), clean, answered, answer: result.answer })
      rows.push({ shop, pool, trace, result, clean, answered })
    }
    save('5.13', { fixtures, text, rows })
    if (rows.some((r) => !r.clean)) throw new Error('隔离检查失败')
  } finally {
    db.close()
  }
}
