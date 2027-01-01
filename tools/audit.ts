import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { catalogCheck } from './catalog.ts'
catalogCheck()
const forbidden =
  /(?:^|[^\w])(?:[a-z]:[\\/](?:users|program files|workspace|ai|models|code)[\\/]|\/(?:Users|home)\/[\p{L}\p{N}_.-]+\/|file:\/\/\/|\.local[\\/]|\\\\[^\s]+\\Users\\)/iu
let count = 0
for (const dir of ['dist', 'src', 'labs', 'docs', 'public']) {
  for (const item of readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (!item.isFile()) continue
    const name = join(item.parentPath, item.name)
    if (dir === 'dist') count++
    if (
      /\.(?:gguf|pem|key|sqlite|db|zip|safetensors|env)$/i.test(name) ||
      statSync(name).size > 25 * 1024 * 1024
    )
      throw Error('不适合发布的文件 ' + name)
    if (!/\.(?:m?[jt]sx?|html|mdx?|json|css|svg|astro)$/i.test(name)) continue
    // PGlite ships this literal default path inside its browser-only virtual filesystem.
    const raw = readFileSync(name, 'utf8')
    for (const root of [resolve('.'), homedir()]) {
      const normalized = root.replaceAll('\\', '/').toLowerCase()
      if (
        normalized.length > 4 &&
        raw.replaceAll('\\\\', '/').replaceAll('\\', '/').toLowerCase().includes(normalized)
      )
        throw Error('移除个人目录 ' + name)
    }
    if (dir === 'dist' && name.endsWith('.html')) {
      for (const [anchor, href] of raw.matchAll(/<a\s[^>]*?href="(https?:\/\/[^"]+)"[^>]*>/g)) {
        if (href.endsWith('.zip')) continue
        if (!anchor.includes('target="_blank"') || !anchor.includes('rel="noopener noreferrer"'))
          throw Error(name + ' 外部资料应在新标签打开 ' + href)
        if (href.includes('/commit/labs-')) throw Error(name + ' 请改用发布页 ' + href)
      }
      for (const match of raw.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
        const url = new URL(match[1], 'https://example.org')
        const target = join(
          'dist',
          decodeURIComponent(url.pathname),
          url.pathname.endsWith('/') ? 'index.html' : '',
        )
        if (!statSync(target, { throwIfNoEntry: false })?.isFile())
          throw Error(name + ' 中找不到 ' + target)
      }
    }
    const text =
      dir === 'dist' && name.endsWith('.js') ? raw.replaceAll('/home/postgres/.pgpass', '') : raw
    if (forbidden.test(text))
      throw Error('请用可移植的项目路径 ' + name + '。匹配到 ' + text.match(forbidden)?.[0])
  }
}
if (count > 20000) throw Error('超出静态文件数')
if (!statSync('dist/404.html', { throwIfNoEntry: false })?.isFile())
  throw Error('缺少静态站点的 404.html')
console.log('静态产物检查通过，共 ' + count + ' 个文件')
