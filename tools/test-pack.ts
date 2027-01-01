import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { unzipSync } from 'fflate'
import catalog from '../src/data/catalog.json' with { type: 'json' }
import { strict as assert } from 'node:assert'
const root = mkdtempSync(join(tmpdir(), 'explorer lab-'))
const runner = process.env.npm_execpath
assert.ok(runner?.includes('pnpm'), '请使用 pnpm test:packages')
function run(where: string, ...args: string[]) {
  const r = spawnSync(process.execPath, [runner!, ...args], {
    cwd: where,
    encoding: 'utf8',
    timeout: 180000,
  })
  if (r.status !== 0) throw Error((r.error?.message || r.stderr || r.stdout).slice(-1000))
}
let first = true
for (const { id, kind } of catalog) {
  if (kind === '网页') continue
  const dir = join(root, id)
  const files = unzipSync(readFileSync('build/packages/ai-explorer-' + id + '.zip'))
  const readme = new TextDecoder().decode(files['README.md'])
  assert.ok(readme.includes('### 先预测') && readme.includes('### 换个场景'))
  for (const [file] of readme.matchAll(/labs\/[\w./-]+\.(?:ts|json|yaml|md)\b/g))
    assert.ok(files[file], id + ' 说明引用的文件缺失 ' + file)
  for (const [name, bytes] of Object.entries(files)) {
    const dest = resolve(dir, name)
    assert.ok(dest.startsWith(join(dir, '/')))
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, bytes)
  }
  if (first) {
    for (const name of ['package.json', 'pnpm-lock.yaml'])
      writeFileSync(join(root, name), files[name])
    run(root, 'install', '--frozen-lockfile', '--ignore-scripts')
    first = false
  }
  if (id === '3.09') for (const n of ['3.06', '3.08']) assert.ok(files['labs/03/' + n + '.ts'])
  if (id === '6.14') {
    assert.ok(files['labs/06/SKILL.md'])
    assert.ok(files['labs/06/exchange-check/SKILL.md'])
    const { loadSkill } = await import(pathToFileURL(join(dir, 'labs', '06', 'skill.ts')).href)
    assert.ok((await loadSkill('想换货')).body.includes('缺少确认'))
    assert.equal((await loadSkill('查物流')).body, '')
  }
  if (id === '4.11') assert.ok(files['labs/04/preview.ts'])
  const extension = new Map([
    ['4.10', 'labs/04/retrieval.test.ts'],
    ['5.13', 'labs/05/rag.test.ts'],
    ['9.14', 'labs/09/corpus-ledger.test.ts'],
    ['9.33', 'labs/09/corpus-ledger.test.ts'],
  ]).get(id)
  if (extension) {
    run(dir, 'exec', 'node', '--test', extension)
    console.log('tested', id, extension)
  }
  const entry = await import(pathToFileURL(join(dir, 'labs', '0' + id[0], id + '.ts')).href)
  assert.equal(typeof entry.default, 'function')
  if (
    [
      '2.13',
      '3.10',
      '4.08',
      '4.11',
      '6.11',
      '7.06',
      '7.07',
      '7.09',
      '8.09',
      '9.23',
      '9.24',
      '9.39',
      '9.46',
      '9.48',
    ].includes(id)
  ) {
    if (id === '7.09') run(dir, 'lab', '7.08')
    run(dir, 'lab', id)
    console.log('ran', id)
  }
}
console.log('100 份独立解压目录均可加载。共用同一份全新锁定依赖。')
