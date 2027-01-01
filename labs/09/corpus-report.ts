import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'

export const folder = join(process.cwd(), 'runs', 'architecture')
export async function database<T>(id: string, work: (db: PGlite) => Promise<T>) {
  mkdirSync(folder, { recursive: true })
  const db = new PGlite(join(folder, id + '.pglite'))
  try {
    return await work(db)
  } finally {
    await db.close()
  }
}
export function report(id: string, data: unknown) {
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder, id + '.json'), JSON.stringify(data, null, 2) + '\n')
  console.log('已保存 runs/architecture/' + id + '.json')
}
