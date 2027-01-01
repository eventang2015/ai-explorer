import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const id = process.argv[2] ?? ''
if (!/^[1-9]\.\d{2}$/.test(id)) throw new Error('请指定实验编号，例如 pnpm lab 1.13')
const entry = resolve('labs', id[0].padStart(2, '0'), id + '.ts')
if (!existsSync(entry)) throw new Error('当前版本没有该本机实验，请核对课号和实验类型。')
try {
  const { default: run } = await import(pathToFileURL(entry).href)
  await run()
} catch (e) {
  console.error(id + ' 未完成。', e instanceof Error ? e.message : '请检查实验配置')
  process.exitCode = 1
}
