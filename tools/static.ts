import { zipSync, unzipSync } from 'fflate'
import { readFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { strict as assert } from 'node:assert'

// Only include files emitted by the static build. Course source archives stay on GitHub.
const files: Record<string, Uint8Array> = {}
for (const entry of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory()) continue
  assert.ok(entry.isFile())
  const file = join(entry.parentPath, entry.name)
  const key = relative('dist', file).split(sep).join('/')
  assert.ok(!key.startsWith('.') && !key.startsWith('/'))
  assert.ok(!/\.(?:zip|db|gguf|sqlite|env|key|pem)$/i.test(key))
  files[key] = readFileSync(file)
}
assert.ok(files['index.html'] && files['map/index.html'])
assert.ok(files['404.html'], '缺少顶层 404.html，失效的链接可能被重写到首页')
assert.equal(
  Object.keys(files).filter((name) => /^learn\/[1-9]\.\d{2}\/index\.html$/.test(name)).length,
  170,
)
mkdirSync('build', { recursive: true })
const target = 'build/ai-explorer-static.zip'
writeFileSync(target, zipSync(files, { level: 6 }))
const bytes = readFileSync(target)
const restored = unzipSync(bytes)
assert.deepEqual(Object.keys(restored).sort(), Object.keys(files).sort())
for (const [name, body] of Object.entries(files))
  assert.equal(Buffer.compare(restored[name], body), 0, name)
console.log(target, Object.keys(files).length, 'files', bytes.length, 'bytes')
