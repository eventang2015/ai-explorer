import { questions, policy } from '../04/data.ts'
import {
  connect,
  encodeCorpus,
  lookup,
  readCorpus,
  replaceIndex,
  save,
  sources,
  type Encoded,
} from '../04/store.ts'
import { queryVector } from '../04/bge.ts'
import { key } from './pipeline.ts'

export default async function run() {
  const base = readCorpus()
  const db = connect(':memory:')
  try {
    const text = questions[0].text
    const vector = await queryVector(text)
    const cache = new Map<string, string[]>()
    function install(rows: Encoded[]) {
      replaceIndex(db, rows)
      cache.clear()
    }
    function query() {
      const cacheKey = JSON.stringify(['A', text])
      const cached = cache.get(cacheKey)
      if (cached) return { cached: true, ids: cached }
      const hits = lookup(db, 'A', vector, 5)
      const pool = sources(db, 'A')
      const ids = hits.map((h) => key(pool.find((d) => d.id === h.id)!))
      cache.set(cacheKey, ids)
      return { cached: false, ids }
    }
    install(base)
    const before = query()
    const warm = query()
    const [replacement] = await encodeCorpus([
      policy('S10-P', '音箱S10·到货破损换货照片', '申请换货需拍机身、面单和包装封口。', {
        version: 3,
        since: '2026-10-01',
      }),
    ])
    install([...base.filter((d) => d.id !== 'S10-P' && d.id !== 'S11-P'), replacement])
    const after = query()
    const warmedAgain = query()
    const current = sources(db, 'A').map(key)
    const obsolete = ['A/S10-P@2', 'A/S11-P@1']
    if (
      !warm.cached ||
      after.cached ||
      !warmedAgain.cached ||
      !after.ids.includes(key(replacement)) ||
      obsolete.some(
        (id) => !before.ids.includes(id) || current.includes(id) || warmedAgain.ids.includes(id),
      )
    )
      throw new Error('请检查原始召回、更新事务或缓存失效')
    const report = { text, before, warm, obsolete, after, warmedAgain, current }
    console.log({ before, warm, after, warmedAgain })
    save('5.12', report)
  } finally {
    db.close()
  }
}
