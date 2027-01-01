import { mentioned } from '../src/lib/preparation.ts'
import { readFileSync, existsSync } from 'node:fs'
export function catalogCheck() {
  const entries = JSON.parse(readFileSync('src/data/catalog.json', 'utf8'))
  const counts = [16, 15, 14, 16, 15, 15, 15, 16, 48]
  const ids = counts.flatMap((n, i) =>
    Array.from({ length: n }, (_, j) => i + 1 + '.' + String(j + 1).padStart(2, '0')),
  )
  const totals = new Map<string, number>()
  let articles = 0
  for (const [i, id] of ids.entries()) {
    const row = entries[i]
    if (row?.id !== id || !row.goal || !row.title) throw Error('目录编号或验收信息缺失 ' + id)
    totals.set(row.kind, (totals.get(row.kind) ?? 0) + 1)
    const path = 'src/content/lessons/' + id + '.mdx'
    if (!existsSync(path)) {
      if (process.argv.includes('--release')) throw Error('缺少课程 ' + id)
      continue
    }
    const source = readFileSync(path, 'utf8')
    if (!source.includes('[[LAB') || !source.includes('随堂测验'))
      throw Error('实验或测验缺失 ' + id)
    if (row.kind !== '网页' && !existsSync('labs/0' + id[0] + '/' + id + '.ts'))
      throw Error('实验入口缺失 ' + id)
    if (process.argv.includes('--release') && !existsSync('dist/learn/' + id + '/index.html'))
      throw Error('未生成网页 ' + id)
    if (id !== '1.01' && !/\*\*答案\*\*\s*[ABC]/.test(source)) throw Error('缺少测验解答 ' + id)
    if (process.argv.includes('--release')) {
      const html = readFileSync('dist/learn/' + id + '/index.html', 'utf8')
      if (
        !html.includes('data-practice=') ||
        !html.includes('data-slot=') ||
        html.includes('[[LAB') ||
        html.includes('[[QUIZ') ||
        (id !== '1.01' && !html.includes('<details data-answer='))
      )
        throw Error('检查初始实验或答案状态 ' + id)
      const intro = html.split('<article')[0].split('class="prereqs')[1] ?? ''
      for (const n of mentioned(source))
        if (!intro.includes('href="/learn/' + n + '/"'))
          throw Error('正文先修缺少链接 ' + id + ' → ' + n)
    }
    articles++
  }
  if (
    entries.length !== 170 ||
    totals.get('网页') !== 70 ||
    totals.get('本机') !== 90 ||
    totals.get('选修') !== 10
  )
    throw Error('目录与规划不符')
  console.log('课程记录 ' + articles + '/170')
}
