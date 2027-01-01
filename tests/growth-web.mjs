import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { release } from '../src/lib/links.ts'

export async function growthChecks(browser, baseURL, out) {
  mkdirSync(out, { recursive: true })
  const p = await browser.newPage({ baseURL, viewport: { width: 320, height: 840 } })
  const $ = (s) => p.locator(s)
  const errors = []
  p.setDefaultTimeout(11000)
  if (baseURL.startsWith('https://')) p.setDefaultNavigationTimeout(45000)
  p.on('pageerror', (err) => errors.push(err.message))
  const tap = async (name, scope = p) => scope.getByRole('button', { name, exact: true }).click()
  const go = async (url) => {
    assert.ok((await p.goto(url, { waitUntil: 'domcontentloaded' })).ok(), url)
  }
  const fits = async () =>
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      p.url(),
    )
  try {
    await go('/learn/2.15/')
    await p
      .context()
      .route('https://github.com/**', (route) =>
        route.fulfill({ body: 'release', contentType: 'text/plain' }),
      )
    const link = $('a[href="' + release + '"]:visible').first()
    await link.waitFor()
    const [tab] = await Promise.all([p.context().waitForEvent('page'), link.click()])
    await tab.waitForURL(release)
    assert.ok(p.url().includes('/learn/2.15/'))
    assert.equal(await tab.evaluate(() => !!window.opener), false)
    await tab.close()
    await p.context().unroute('https://github.com/**')
    await go('/start/')
    const links = await $('[data-primer-id]').evaluateAll((ns) =>
      ns.map((n) => n.getAttribute('href')),
    )
    assert.equal(links.length, 24)
    for (const [i, path] of links.entries()) {
      await go(path)
      await $('#guide-mode').waitFor()
      if (!i) {
        await $('#guide-mode').click()
        await $('#my-guess').fill('会分到一起')
      }
      await $('#step-panel').waitFor()
      await $('.casefile summary').click()
      assert.equal(await $('.timeline [aria-current=step]').count(), 1)
      await $('.casefile summary').click()
      for (let j = 0; j <= 6; j++) {
        const target = ['#guess', '#task', '.predict', '#check', '#solo', '#unknown', '#recap-end'][
          j
        ]
        await $(target).waitFor()
        assert.equal(
          await $('[data-go-step][aria-current=step]').getAttribute('data-go-step'),
          String(j),
        )
        if (j === 2 && !i) assert.match(await $('.predict').innerText(), /会分到一起/)
        if (j === 1 && i === 9) {
          await $('#task [data-focus]').click()
          await p.evaluate(() => document.activeElement.blur())
          await p.keyboard.press('Escape')
          await $('#task[data-full]').waitFor({ state: 'detached' })
        }
        if (j === 1 && [9, 10, 12, 14, 17, 21].includes(i + 1)) {
          const box = $('#workbench')
          await box.locator(':scope > summary').click()
          const choose = (name) => tap(name, box)
          if (i === 11) {
            await choose('本机写 · 查')
            assert.match(await box.locator('li').first().innerText(), /签收状态/)
            await choose('云端写 · 查')
            await box.getByLabel('订单编号').uncheck()
            assert.match(await box.innerText(), /未核实/)
          } else if (i === 16) {
            await choose('检索排序')
            await choose('修复这里，重放同一问题')
            assert.match(await box.innerText(), /找到起点/)
          } else if (i === 20) {
            await choose('不认识的状态')
            await choose('提交新申请')
            assert.match(await box.innerText(), /再查约定/)
            await choose('转人工')
            assert.match(await box.innerText(), /符合约定/)
          } else {
            await choose({ 9: '断开仓库', 10: '回错一单', 14: 'B · 12 格' }[i + 1])
            await choose('运输中')
            assert.match(await box.innerText(), /再核对一次/)
            await choose('暂时无法核实')
            assert.match(await box.innerText(), /判断正确/)
          }
          await fits()
        }
        if (j === 5 && i === 23) await $('#industry[aria-pressed=true]').waitFor()
        if (j < 6) await $('#step-next').click()
      }
      await fits()
    }
    await go(links[0] + '#unknown')
    await $('#unknown[open]').waitFor()
    await $('#guide-mode').click()
    await $('#guess').waitFor()
    await $('#task').waitFor()
    await p.evaluate(() =>
      localStorage.setItem(
        'ae-progress-0.07',
        JSON.stringify({ nextRecall: Date.now() - 1000, operated: true, unknownHint: true }),
      ),
    )
    await go('/start/review/')
    await $('fieldset:enabled').waitFor()
    await fits()
    assert.match(await $('legend').first().innerText(), /到期 1/)
    await $('textarea').fill('不保存这句话')
    await tap('对照参考')
    await tap('我能解释')
    const row = () => p.evaluate(() => JSON.parse(localStorage.getItem('ae-progress-0.07')))
    const a = await row()
    assert.ok(a.operated && a.unknownHint && a.recallStep === 1)
    assert.ok(!JSON.stringify(a).includes('不保存这句话'))
    await tap('对照参考')
    await tap('我能解释')
    assert.deepEqual(await row(), a)
    assert.match(await $('main [role=status]').first().innerText(), /原定时间保留/)
    await tap('还没想起')
    assert.equal((await row()).missedRecall, true)
    await p.screenshot({ path: out + '/recall.png' })
    await go('/me/')
    await $('#restore:enabled').waitFor()
    const fresh = {
      nextRecall: 2000000000000,
      recallStep: 2,
      unknownTries: 2,
      unknown: true,
      unknownHint: true,
      missedRecall: false,
    }
    const snapshot = () =>
      p.evaluate(() =>
        ['0.08', '0.09'].map((id) => JSON.parse(localStorage.getItem('ae-progress-' + id))),
      )
    const prior = await snapshot()
    const legacy = { operated: true, quiz: true, transfer: true, solo: true }
    p.once('dialog', (d) => d.accept())
    await $('#restore').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ version: 1, items: { 0.08: legacy, 0.09: fresh } })),
    })
    await $('#message').filter({ hasText: '导入完成' }).waitFor()
    const records = await snapshot()
    assert.deepEqual(records, [{ ...prior[0], ...legacy }, { ...prior[1], ...fresh }])
    assert.equal(records[0].nextRecall, undefined)
    assert.deepEqual(errors, [])
    console.log('24 × 7 步骤、6 组追查、沉浸返回、复习重排、2.15 新标签通过')
  } finally {
    await p.close()
  }
}
