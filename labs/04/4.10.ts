import { readFileSync } from 'node:fs'
import { connect, indexFile, lookup, openIndex, readCorpus, replaceIndex, save } from './store.ts'
import { scan } from './vector.ts'
export default async function run() {
  const rows = readCorpus()
  const { query } = JSON.parse(readFileSync(indexFile(), 'utf8'))
  const write = connect()
  try {
    replaceIndex(write, rows)
  } finally {
    write.close()
  }
  const db = openIndex()
  try {
    const start = performance.now()
    const exact = scan(rows, query.vector, 5)
    const split = performance.now()
    const sqlite = lookup(db, 'A', query.vector, 5)
    const end = performance.now()
    const match = exact.every((row, i) => row.id === sqlite[i]?.id)
    const report = {
      version: db.prepare('SELECT sqlite_version() AS sqlite, vec_version() AS vec').get(),
      query: query.text,
      exact,
      sqlite,
      match,
      scanMs: split - start,
      sqliteMs: end - split,
    }
    console.log(report)
    save('4.10', report)
    if (!match) throw new Error('核对归一化、同分和 Float32 精度')
  } finally {
    db.close()
  }
}
