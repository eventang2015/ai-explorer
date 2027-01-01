import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, posix } from 'node:path'
import { zipSync, unzipSync, strToU8 } from 'fflate'
import { strict as assert } from 'node:assert'
import catalog from '../src/data/catalog.json' with { type: 'json' }
import { problem } from '../src/lib/practice.ts'
import { prepare } from '../src/lib/preparation.ts'
import { tag } from '../src/lib/links.ts'
const out = 'build/packages'
mkdirSync(out, { recursive: true })
const entries = catalog.filter((r) => r.kind !== '网页')
assert.equal(entries.length, 100)
const extra: Record<string, string[]> = {
  '6.14': ['6.13'],
  '7.09': ['7.08'],
  '9.47': ['6.13'],
  '6.13': ['4.09', '4.10'],
  '8.13': ['8.12'],
  '8.14': ['8.12'],
}
const entry = (id: string) => 'labs/0' + id[0] + '/' + id + '.ts'
const text = (file: string) => readFileSync(file, 'utf8')
const practice: Record<string, string[][]> = Object.assign(
  {},
  ...['early', 'middle', 'final'].map((name) =>
    JSON.parse(text('src/data/practice/' + name + '.json')),
  ),
)
function exercise(title: string, values: string[]) {
  const { q, options, correct, why } = problem(values)
  return [
    '### ' + title,
    q,
    '- A. ' + options[0] + '\n- B. ' + options[1],
    '<details><summary>对照推演</summary>',
    'AB'[correct] + '。' + why,
    '</details>',
  ].join('\n\n')
}
for (const { id, title, goal, kind } of entries) {
  const { before, note, mode, extraOnly } = prepare(id, kind)
  const files: Record<string, Uint8Array> = {}
  const lesson = text('src/content/lessons/' + id + '.mdx')
  function include(file: string) {
    if (Object.hasOwn(files, file)) return
    assert.match(file, /^labs\/(?:0[1-9]\/(?:[\w-]+\/)*|shared\/)?[\w.-]+\.(?:ts|yaml|json|md)$/)
    const source = text(file)
    files[file] = strToU8(source)
    if (!file.endsWith('.ts')) return
    for (const m of source.matchAll(
      /(?:from\s*|import\s*\(\s*|new URL\(\s*)['"](\.\.?\/[^'"]+\.(?:ts|json))['"]/g,
    ))
      include(posix.join(posix.dirname(file), m[1]))
  }
  // Explicit reading material and follow-up test commands may not be imported by the lab.
  for (const [, file] of lesson.matchAll(/\b(labs\/(?:[\w-]+\/)*[\w.-]+\.(?:ts|json|yaml|md))\b/g))
    include(file)
  if (id === '6.14') include('labs/06/exchange-check/SKILL.md')
  include('labs/run.ts')
  include('labs/shared/README.md')
  include('labs/shared/model.test.ts')
  for (const name of [
    id,
    ...before,
    ...(extra[id] ?? []),
    ...Array.from(lesson.matchAll(/pnpm lab ([1-9]\.\d{2})/g), (m) => m[1]),
  ]) {
    if (existsSync(entry(name))) include(entry(name))
  }
  if (id[0] === '3') include('labs/03/compare.ts')
  if (Object.hasOwn(files, 'labs/09/corpus-code.ts'))
    for (const n of ['registry', 'loop', 'policy']) include('labs/06/' + n + '.ts')
  if (['4', '5'].includes(id[0]) || Object.keys(files).some((k) => k.startsWith('labs/04/'))) {
    include('labs/04/4.09.ts')
    include('labs/04/4.10.ts')
    include('labs/04/compose.yaml')
    include('labs/04/README.md')
    include('labs/04/preview.json')
  }
  for (const stage of ['05', '08', '09'])
    if (Object.keys(files).some((k) => k.startsWith('labs/' + stage + '/')))
      include('labs/' + stage + '/README.md')
  for (const name of ['package.json', 'pnpm-lock.yaml'])
    files[name] = strToU8(text('tools/bundle/' + name))
  files['README.md'] = strToU8(
    [
      '# AI Explorer · ' + id + ' ' + title,
      '课程版本 ' +
        tag +
        '。本包提供本课入口、相关共享模块及前置步骤。阶段说明中提及的其他独立课程可从完整仓库获取。',
      goal,
      '使用 Node.js 24.14 或更新版本和 pnpm 10。在当前目录安装依赖后运行。请先读下方课程说明，确认所需服务与前置实验。模型权重不随包分发，复用已有文件即可。',
      mode + '。' + note,
      '    pnpm install --frozen-lockfile',
      ...(before.length
        ? [
            extraOnly
              ? '仅做扩展对比时运行下列准备命令，需要本地模型。单独做本课可跳过。'
              : '若需准备上文的产物，按顺序在本包内运行。',
            before.map((n) => '    pnpm lab ' + n).join('\n'),
          ]
        : []),
      '本课入口',
      '    pnpm lab ' + id,
      ...Object.keys(files)
        .filter((k) => k.endsWith('README.md'))
        .map((p) => '[' + p + '](' + p + ')'),
      lesson
        .replace('[[LAB]]', exercise('先预测', practice[id][0]) + '\n\n    pnpm lab ' + id)
        .replaceAll('](/', '](https://ai-explorer-1nw.pages.dev/'),
      exercise('换个场景', practice[id][1]),
    ].join('\n\n'),
  )
  const bytes = zipSync(files, { level: 6, mtime: new Date(2026, 0, 1) })
  const path = join(out, 'ai-explorer-' + id + '.zip')
  writeFileSync(path, bytes)
  const restored = unzipSync(readFileSync(path))
  assert.deepEqual(Object.keys(restored).sort(), Object.keys(files).sort())
  for (const name in files) assert.equal(Buffer.compare(restored[name], files[name]), 0)
  console.log(id, Object.keys(files).length, bytes.length)
}
