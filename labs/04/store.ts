import { DatabaseSync } from 'node:sqlite'
import * as sqliteVec from 'sqlite-vec'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { asOf, documents, questions, type Policy, type Shop } from './data.ts'
import { embed, model, prefix } from './bge.ts'
import { norm, type Hit } from './vector.ts'

export const output = join(process.cwd(), 'runs', 'retrieval')
export function save(name: string, value: unknown) {
  mkdirSync(output, { recursive: true })
  writeFileSync(join(output, name + '.json'), JSON.stringify(value, null, 2) + '\n')
  console.log('已保存 runs/retrieval/' + name + '.json')
}

export type Encoded = Policy & { vector: number[] }

export async function encodeCorpus(rows: Policy[]) {
  const vectors = await embed(rows.map((d) => d.text))
  return rows.map((d, i) => ({ ...d, vector: vectors[i] }))
}

export function validEmbedding(v: number[]) {
  if (v.length !== 512 || Math.abs(norm(v) - 1) > 1e-5) throw new Error('需要归一化的 512 维向量')
}
export function indexFile() {
  return join(output, '4.09.json')
}
export function readCorpus(): Encoded[] {
  const fail = '向量文件缺失或样本已变化，请先运行 pnpm lab 4.09'
  let snapshot
  try {
    snapshot = JSON.parse(readFileSync(indexFile(), 'utf8'))
  } catch {
    throw new Error(fail)
  }
  if (
    snapshot.model !== model ||
    snapshot.prefix !== prefix ||
    JSON.stringify(snapshot.questions) !== JSON.stringify(questions) ||
    JSON.stringify(snapshot.documents.map(({ vector, ...row }: Encoded) => row)) !==
      JSON.stringify(documents)
  )
    throw new Error(fail)
  for (const row of snapshot.documents) validEmbedding(row.vector)
  return snapshot.documents
}

export const dbPath = join(output, 'policies.sqlite')
export function connect(path = dbPath, readOnly = false) {
  const db = new DatabaseSync(path, { allowExtension: true, readOnly })
  try {
    sqliteVec.load(db)
    db.enableLoadExtension(false)
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

// 教学规模用普通 SQLite 表和 sqlite-vec 的精确距离。一个条款可以有多个版本。
export function replaceIndex(db: DatabaseSync, rows: Encoded[]) {
  db.exec('BEGIN IMMEDIATE')
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS policies (
      shop TEXT, id TEXT, version INTEGER, since TEXT, until TEXT, deleted INTEGER,
      source TEXT NOT NULL, embedding BLOB NOT NULL, PRIMARY KEY(shop,id,version)
    ); DELETE FROM policies;`)
    const insert = db.prepare('INSERT INTO policies VALUES(?,?,?,?,?,?,?,?)')
    for (const { vector, ...row } of rows) {
      validEmbedding(vector)
      insert.run(
        row.shop,
        row.id,
        row.version,
        row.since,
        row.until ?? null,
        Number(!!row.deleted),
        JSON.stringify(row),
        new Float32Array(vector),
      )
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

// 先约束分店和生效区间，再算距离。有效期为左闭右开，重叠版本须人工处理。
const where = 'shop=? AND since<=? AND (until IS NULL OR until>?) AND deleted=0'
export function lookup(
  db: DatabaseSync,
  shop: Shop,
  query: number[],
  k: number,
  day = asOf,
): Hit[] {
  validEmbedding(query)
  if (!Number.isInteger(k) || k < 1) throw new Error('无效候选数')
  const conflict = db
    .prepare('SELECT id FROM policies WHERE ' + where + ' GROUP BY id HAVING COUNT(*)>1')
    .get(shop, day, day)
  if (conflict) throw new Error('版本冲突，停止作答：' + conflict.id)
  const result = db
    .prepare(
      `WITH allowed AS MATERIALIZED (
    SELECT id,embedding FROM policies WHERE ${where}
  ) SELECT id,1-vec_distance_cosine(embedding,?) AS score FROM allowed
    ORDER BY score DESC,id ASC LIMIT ?`,
    )
    .all(shop, day, day, new Float32Array(query), k)
  return result.map((row) => ({ id: String(row.id), score: Number(row.score) }))
}
export function sources(db: DatabaseSync, shop: Shop, day = asOf): Policy[] {
  return db
    .prepare('SELECT source FROM policies WHERE ' + where + ' ORDER BY id')
    .all(shop, day, day)
    .map((row) => JSON.parse(String(row.source)))
}
export function openIndex() {
  const rows = readCorpus()
  const db = connect(dbPath, true)
  try {
    const saved = db.prepare('SELECT source,embedding FROM policies ORDER BY rowid').all()
    if (
      saved.length !== rows.length ||
      saved.some(({ source, embedding }, i) => {
        const { vector, ...row } = rows[i]
        return (
          source !== JSON.stringify(row) ||
          !(embedding instanceof Uint8Array) ||
          !Buffer.from(embedding).equals(Buffer.from(new Float32Array(vector).buffer))
        )
      })
    )
      throw new Error('索引与编码不匹配，请重跑 pnpm lab 4.10')
    return db
  } catch (error) {
    db.close()
    throw error
  }
}
