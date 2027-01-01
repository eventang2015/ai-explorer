import { mkdir, writeFile, rename } from 'node:fs/promises'
import { join } from 'node:path'

export async function save(id: string, details: object) {
  const path = join('runs', id + '.json')
  await mkdir('runs', { recursive: true })
  const report = { id, recordedAt: new Date().toISOString(), node: process.version, ...details }
  const temp = path + '.' + process.pid + '.tmp'
  await writeFile(temp, JSON.stringify(report, null, 2) + '\n', 'utf8')
  await rename(temp, path)
  console.log('完整记录已保存至', path)
}

export const sizes = ['small', 'large'] as const
