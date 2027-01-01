import { chromium } from 'playwright'
import { learningChecks, workshopChecks } from './learning-web.mjs'
import { actionChecks } from './actions-web.mjs'
import { extraChecks } from './extra-primer.mjs'
import { insideChecks } from './inside-web.mjs'
import { appliedChecks } from './applied-web.mjs'
import { tinyChecks } from './inside-tiny-web.mjs'
import { compareChecks } from './compare-web.mjs'
import { unknownChecks } from './unknown-web.mjs'
import { growthChecks } from './growth-web.mjs'
import { atlasChecks } from './atlas-web.mjs'
import { deepenChecks } from './deepen-web.mjs'
import { journeyChecks } from './journey-web.mjs'
import { primerChecks } from './primer-web.mjs'
import { replayChecks } from './replay-web.mjs'
import { visualChecks } from './visual-labs.mjs'
import { pathChecks } from './paths-web.mjs'
import { guideChecks } from './guide-web.mjs'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { unzipSync } from 'fflate'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import preview from '../labs/04/preview.json' with { type: 'json' }
import { scan } from '../labs/04/vector.ts'
import catalog from '../src/data/catalog.json' with { type: 'json' }
import { tag, lessonArchive, release } from '../src/lib/links.ts'
const zip = process.argv.includes('--zip')
  ? unzipSync(await readFile('build/ai-explorer-static.zip'))
  : null
const out = zip ? '.local/evidence/zip-web' : '.local/evidence/web'
mkdirSync(out, { recursive: true })
async function asset(key) {
  if (zip) return Object.hasOwn(zip, key) ? zip[key] : undefined
  try {
    return await readFile('dist/' + key)
  } catch (err) {
    if (err.code !== 'ENOENT' && err.code !== 'ENOTDIR') throw err
  }
}
const missing = await asset('404.html')
assert.ok(missing, '缺少 404.html')
const mime = {
  '.html': 'text/html;charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.wav': 'audio/wav',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
}
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const file = url.pathname.slice(1) + (url.pathname.endsWith('/') ? 'index.html' : '')
  if (!/^[\w./-]+$/.test(file) || file.split('/').includes('..')) {
    res.writeHead(400).end()
    return
  }
  const buf = await asset(file)
  if (buf) {
    res
      .writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' })
      .end(buf)
  } else {
    res.writeHead(404, { 'content-type': mime['.html'] }).end(missing)
  }
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const baseURL = 'http://127.0.0.1:' + server.address().port
console.log(zip ? '从静态 ZIP 读取 ' + Object.keys(zip).length + ' 个文件' : '从 dist 读取静态站点')
let browser
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
  const fresh = process.argv.includes('--paths')
  const focused = process.argv.includes('--learning') || fresh
  if (
    fresh ||
    (!focused && !process.argv.includes('--original') && !process.argv.includes('--guide'))
  ) {
    await pathChecks(browser, baseURL, out + '/paths')
    await primerChecks(browser, baseURL, out + '/primer')
    await actionChecks(browser, baseURL)
    await extraChecks(browser, baseURL, out + '/extra')
    await journeyChecks(browser, baseURL, out + '/journey')
    await insideChecks(browser, baseURL, out + '/inside')
    await deepenChecks(browser, baseURL, out + '/deepen')
    await appliedChecks(browser, baseURL, out + '/applied')
    await atlasChecks(browser, baseURL, out + '/atlas')
    await tinyChecks(browser, baseURL, out + '/tiny')
    await compareChecks(browser, baseURL, out + '/compare')
    await unknownChecks(browser, baseURL, out + '/unknown')
    await growthChecks(browser, baseURL, out + '/growth')
    await replayChecks(browser, baseURL)
    await visualChecks(browser, baseURL, out + '/visual')
  }
  if (!fresh && !process.argv.includes('--original')) {
    await learningChecks(browser, baseURL)
    await workshopChecks(browser, baseURL, out + '/workshops')
    if (!focused) await guideChecks(browser, baseURL, out + '/guide')
  }
  const errors = []
  for (const [width, height] of focused || process.argv.includes('--guide')
    ? []
    : [
        [1440, 920],
        [390, 844],
      ]) {
    const p = await browser.newPage({ baseURL, viewport: { width, height } })
    p.setDefaultTimeout(5500)
    p.on('pageerror', (err) => errors.push(p.url() + ': ' + err.message))
    const dbFiles = []
    const invalidLesson = '/learn/0.00/'
    p.on('response', (r) => {
      if (r.url() === baseURL + invalidLesson && r.status() === 404) return
      if (/\.(wasm|data)$|vector\.tar|\/database\./.test(r.url())) dbFiles.push(r)
      if (r.status() >= 400) errors.push('HTTP ' + r.status() + ' ' + r.url())
    })
    const $ = (s) => p.locator(s)
    const go = async (path) => {
      const res = await p.goto(path)
      assert.equal(res.status(), 200, path)
    }
    const fits = async () =>
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        'overflow ' + p.url() + ' ' + width,
      )
    const snap = async (name) => p.screenshot({ path: out + '/' + name + '-' + width + '.png' })
    assert.equal((await p.goto(invalidLesson)).status(), 404)
    assert.equal(await $('h1').innerText(), '找不到这个页面')
    await fits()
    await $('.theme-btn').click()
    await snap('missing')
    await $('.missing a[href="/courses/?search"]').click()
    await $('#filter:focus').waitFor()
    assert.equal(await $('html').getAttribute('data-theme'), 'dark')
    await $('.theme-btn').click()
    assert.equal((await p.request.get('/_astro/missing.wasm')).status(), 404)
    await go('/')
    assert.equal(await $('html').getAttribute('data-theme'), 'light')
    await p.waitForSelector('astro-island:not([ssr])')
    await fits()
    await snap('home')
    await $('.home-demo input').fill('换')
    await p.waitForFunction(() => document.querySelector('.vector')?.textContent.includes('[1, 0]'))
    await $('#start').click()
    await $('#lab-1 .boxlab').waitFor()
    await fits()
    if (width < 880) {
      await $('.mobile-toc summary').click()
      await $('.mobile-toc a[href="#lab-1"]').click()
      await $('.mobile-toc summary').click()
    }
    await $('#lab-1 button').filter({ hasText: '批量测试' }).click()
    assert.match(await $('#lab-1').innerText(), /正确 3 \/ 6/)
    await $('#lab-1 [aria-label=下移]').first().click()
    assert.match(await $('#lab-1').innerText(), /换货 → 退款/)
    await $('#lab-2').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await snap('reader')
    await $('#lab-2 label')
      .filter({ hasText: /^不想换$/ })
      .click()
    assert.match(await $('#lab-2 .summary').innerText(), /第 3 位不同/)
    await $('#lab-2 .expand-lab').click()
    await $('.fullscreen').waitFor()
    await p.keyboard.press('Escape')
    await $('.fullscreen').waitFor({ state: 'detached' })
    assert.match(await $('#lab-2 .summary').innerText(), /第 3 位不同/)
    await $('#lab-3 .expand-lab').click()
    await $('.fullscreen').waitFor()
    await snap('lab')
    assert.equal(
      await $('.fullscreen').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      true,
      'lab overflow',
    )
    const panel = async (name) => {
      if (width < 880) await $('.switch-panel').getByRole('button', { name, exact: true }).click()
    }
    for (const expect of ['人工处理', '换货']) {
      await panel('参数')
      await $('.config button').filter({ hasText: '添加样本' }).click()
      if (width < 880) {
        await panel('原理')
        await $('.vote-theory[open] li').first().waitFor()
        await panel('参数')
        await $('.config [role=status]').waitFor()
      }
      await $('.config button').filter({ hasText: '重新训练' }).click()
      await $('.prediction').waitFor()
      assert.ok((await $('.prediction').innerText()).includes(expect))
    }
    await panel('参数')
    await $('.config label')
      .filter({ hasText: /^不想换$/ })
      .click()
    await $('.config button').filter({ hasText: '重新训练' }).click()
    assert.match(await $('.prediction').innerText(), /退款/)
    await panel('任务')
    await $('.task-pane .case').nth(1).click()
    assert.match(await $('.prediction').innerText(), /换货/)
    if (width < 880) {
      await panel('原理')
      assert.match(await $('.vote-theory').innerText(), /7 条样本/)
      await p.setViewportSize({ width: 1280, height: 850 })
      await $('.prediction').waitFor()
      await p.setViewportSize({ width, height })
      await panel('实验')
      assert.match(await $('.prediction').innerText(), /换货/)
    }
    await p.keyboard.press('Escape')
    await $('#notes textarea').fill('第一次差异出在向量。')
    await $('.save-star').first().click()
    await $('.finish').click()
    await go('/me/')
    assert.match(await $('body').innerText(), /第一次差异出在向量。/)
    const [file] = await Promise.all([p.waitForEvent('download'), $('#backup').click()])
    const backup = await file.path()
    const snapshot = JSON.parse(await readFile(backup, 'utf8'))
    assert.equal(snapshot.items['1.01'].note, '第一次差异出在向量。')
    assert.equal(snapshot.items['1.01'].done, true)
    await p.evaluate(() => localStorage.clear())
    await go('/me/')
    p.once('dialog', (d) => d.accept())
    await $('#restore').setInputFiles(backup)
    await p.getByText('导入完成。', { exact: true }).waitFor()
    assert.match(await $('body').innerText(), /第一次差异出在向量。/)
    await go('/journal/')
    await fits()
    await go('/map/#c5.01')
    await fits()
    await snap('concepts')
    assert.equal(await $('[data-term]').count(), 48)
    assert.equal(await $('.network:visible h2').innerText(), '检索增强生成')
    await $('.network:visible .before a[href="#c4.03"]').click()
    await $('[data-focus="4.03"]:visible').waitFor()
    assert.equal(
      await $('.network:visible article a[href^="/learn/"]').getAttribute('href'),
      '/learn/4.03/',
    )
    await $('.lookup input').fill('SSE')
    assert.equal(await $('[data-term]:visible').count(), 1)
    await $('[data-term]:visible').click()
    await $('[data-focus="2.02"]:visible').waitFor()
    await $('.lookup input').fill('zzzz-no-such-term')
    await $('#nomatch').waitFor()
    await $('.lookup input').fill('')
    await fits()
    await go('/learn/7.01/?expand')
    await $('.fullscreen').waitFor()
    await p.keyboard.press('Escape')
    await $('.fullscreen').waitFor({ state: 'detached' })
    await go('/courses/')
    await $('#filter').fill('1.02')
    await fits()
    assert.equal(await $('.course-row:visible').count(), 1)
    await go('/labs/')
    await fits()
    await go('/capstone/')
    await fits()
    assert.equal(await $('details').count(), 12)
    for (const slider of await $('.score input').all())
      await slider.fill(await slider.getAttribute('max'))
    assert.match(await $('#total').innerText(), /100 .*待核实/)
    await $('#gate').check()
    assert.match(await $('#total').innerText(), /达到建议/)
    for (const row of catalog) {
      await go('/learn/' + row.id + '/')
      await $('.quiz').waitFor()
      await $('.boxlab').first().waitFor()
      assert.ok((await $('.experiment').first().innerText()).trim().length > 0, 'missing ' + row.id)
      await fits()
      assert.ok(!/答案\s*[ABC][。．]/.test(await $('.quiz').innerText()), 'quiz spoiler ' + row.id)
      assert.ok(!/\[\[LAB/.test(await $('article').innerText()))
      const lab = $('.experiment').first(),
        body = () => lab.innerText()
      const tap = async (...names) => {
        for (const name of names) await lab.getByRole('button', { name, exact: true }).click()
      }
      const slide = async (index, value) =>
        lab.locator('[type=range]').nth(index).fill(String(value))
      const id = row.id
      if (id === '4.03') {
        assert.equal(dbFiles.length, 0, '点击前不应加载数据库')
        await tap('启动浏览器数据库')
        const status = lab.locator('[role=status],[role=alert]')
        await status.waitFor({ timeout: 90000 })
        assert.match(await status.innerText(), /前五名顺序一致 4\/4/)
        const wasm = dbFiles.filter((r) => r.url().endsWith('.wasm'))
        assert.ok(wasm.length > 0)
        for (const response of wasm)
          assert.match(response.headers()['content-type'], /^application\/wasm/)
        for (const [i, query] of preview.queries.entries()) {
          await tap('问题 ' + (i + 1))
          const rows = await lab.locator('.fx-value').allInnerTexts()
          assert.equal(rows.length, 10)
          for (const [j, hit] of scan(preview.documents, query.vector, 5).entries()) {
            const [doc, distance] = rows[2 * j + 1].split(' · ')
            assert.equal(doc, hit.id)
            assert.ok(Math.abs(Number(distance) + hit.score - 1) < 0.000002)
          }
        }
        console.log(width + 'px：404、主题恢复、数据库按需加载及 4 × 5 条排名和距离复核通过')
      } else if (row.kind !== '网页') {
        assert.ok((await body()).includes('pnpm lab ' + id))
        assert.equal(await lab.locator('a').first().getAttribute('href'), lessonArchive(id))
        const version = lab.locator('a').filter({ hasText: tag })
        assert.equal(await version.getAttribute('href'), release)
        for (const link of await lab.locator('a[href*="/blob/"],a[href*="/releases/tag/"]').all()) {
          assert.equal(await link.getAttribute('target'), '_blank')
          assert.match(await link.getAttribute('rel'), /noopener/)
        }
        assert.ok(
          (await lab.getByText('查看源码', { exact: false }).getAttribute('href')).includes(
            '/' + tag + '/labs/0' + id[0] + '/' + id + '.ts',
          ),
        )
      } else if (!['1', '4', '5'].includes(id[0])) {
        const before = await body()
        switch (id) {
          case '2.01':
            await lab.locator('input[type=checkbox]').check()
            await slide(1, 540)
            assert.match(await body(), /取消，部分/)
            break
          case '2.02':
            await lab.locator('input[type=checkbox]').check()
            assert.match(await body(), /已还原/)
            break
          case '2.03':
            await lab.locator('input[type=checkbox]').first().uncheck()
            break
          case '2.04':
            await tap('凭空编号')
            assert.match(await body(), /不能执行/)
            break
          case '3.01':
          case '3.02':
          case '3.03':
            await slide(0, 10)
            assert.match(await body(), /超出/)
            break
          case '3.04':
            await tap('同意短信', '改为邮件', '撤回同意')
            assert.match(await body(), /已撤回/)
            break
          case '6.01':
          case '6.02':
          case '6.03':
          case '6.04':
            await tap('下一步')
            break
          case '7.01':
            await tap('确认', '取消', '通过')
            assert.match(await body(), /拦截，保留已取消/)
            break
          case '7.03':
            await tap('E1 / S10', 'E1 / S10', 'E1 / S11')
            assert.match(await body(), /冲突/)
            break
          case '7.04':
            await tap('换号重发')
            assert.match(await body(), /2 张/)
            break
          case '8.01':
            await slide(4, 1)
            assert.match(await body(), /5.60 点/)
            break
          case '8.02':
            await slide(1, 1000)
            assert.match(await body(), /TPM 不足/)
            break
          case '9.03':
            await tap('鉴权', '检索', '外部模型')
            assert.match(await body(), /已拦截/)
            break
          case '9.06':
            await tap('从头重放')
            assert.match(await body(), /重复 5/)
            break
          case '9.19':
            await tap('查单', '查制度', '审批', '提交')
            assert.match(await body(), /模拟提交/)
            await tap('拒绝')
            assert.match(await body(), /审批拒绝/)
            break
          case '9.30':
            await tap('未知')
            assert.match(await body(), /等待对账/)
            break
          case '9.43':
            await lab.locator('button').last().click()
            assert.match(await body(), /CallExpression/)
            break
          default:
            await tap('保留本次对照')
            if (await lab.locator('input[type=range]').count()) {
              const first = lab.locator('input[type=range]').first()
              await first.press(
                (await first.inputValue()) === (await first.getAttribute('max')) ? 'Home' : 'End',
              )
            } else await lab.locator('button[aria-pressed=false]').first().click()
            assert.match(await body(), /上一次记录/)
        }
        assert.notEqual(await body(), before, 'no change ' + id)
        await fits()
        const after = await body()
        await $('.expand-lab').first().click()
        await $('.fullscreen').waitFor()
        assert.equal(await body(), after)
        assert.ok(
          await $('.fullscreen').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
          'lab overflow ' + id,
        )
        await p.keyboard.press('Escape')
        await $('.fullscreen').waitFor({ state: 'detached' })
        assert.equal(await body(), after)
        await $('button[aria-label="重置实验"]').first().click()
        assert.equal(await body(), before, 'reset ' + id)
      }
      assert.equal(await $('.challenge fieldset').count(), id === '1.01' ? 6 : 3, id)
      for (const type of ['predict', 'quiz', 'transfer']) {
        const section = $('#' + type)
        for (const field of await section.locator('fieldset').all()) {
          assert.equal(await field.locator('label').count(), type === 'quiz' ? 3 : 2, id)
          await field.locator('label').first().click()
        }
        await section.locator('button').click()
        await section.locator('[role=status]').first().waitFor()
      }
    }
    console.log(width + 'px：导航、首页、每课内容与自测、规则、向量、训练、状态恢复及进度检查完成')
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  server.close()
}
