import { mkdir, mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { save } from '../shared/report.ts'
type Mode = 'always-insert' | 'by-item' | 'by-request'
type Proposal = { file: string; mode: Mode; test: string }
const plan: Proposal[] = [
  { file: 'notes.json', mode: 'by-request', test: 'exchange' },
  { file: 'rules.json', mode: 'by-item', test: 'exchange' },
  { file: 'rules.json', mode: 'by-request', test: 'exchange' },
]
function verify(mode: Mode) {
  const keys = new Set<string>()
  return ['E1', 'E1', 'E2'].map((request, i) => {
    keys.add(mode === 'by-request' ? request : mode === 'by-item' ? 'S10' : String(i))
    return keys.size
  })
}
export async function exercise(limit: number, proposals = plan) {
  await mkdir('runs', { recursive: true })
  const dir = await mkdtemp(join('runs', 'copy-')),
    file = join(dir, 'rules.json')
  await writeFile(file, JSON.stringify({ mode: 'always-insert' }), { flag: 'wx' })
  const history = []
  for (const p of proposals.slice(0, limit)) {
    if (
      p.file !== 'rules.json' ||
      p.test !== 'exchange' ||
      !['by-item', 'by-request', 'always-insert'].includes(p.mode)
    ) {
      history.push({ p, result: '拒绝' })
      continue
    }
    const before = await readFile(file, 'utf8')
    const after = JSON.stringify({ mode: p.mode })
    await writeFile(file, after)
    const counts = verify(JSON.parse(await readFile(file, 'utf8')).mode)
    const pass = counts.join(',') === '1,1,2'
    history.push({ p, before, after, counts, pass })
    if (pass) return { dir, history, status: '待人工复核' }
  }
  return { dir, history, status: '达到上限' }
}
export default async function run() {
  const short = await exercise(2),
    complete = await exercise(3)
  assert.equal(short.status, '达到上限')
  assert.equal(complete.status, '待人工复核')
  console.dir({ short, complete }, { depth: null })
  await save('9.48', { mode: '固定提案回放，只改副本中的规则配置', short, complete })
}
