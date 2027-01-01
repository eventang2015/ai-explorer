import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { primer } from '../src/data/primer.ts'

const changes = {
  0.07: ['语言模型续写', /大语言模型/],
  0.08: ['训练一步', /0\.433/],
  0.09: ['已经', /已经提交/],
  '0.10': ['换成另一单', /先核对编号/],
  0.11: ['附带原图', /输入类型不支持/],
  0.12: ['查单成功', /运输中/],
  0.01: ['同一订单的回执', /已受理/],
  0.02: ['签收 9 票', /签收/],
}

export async function primerChecks(browser, baseURL, out) {
  mkdirSync(out, { recursive: true })
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: width === 390 ? 844 : 940 },
      hasTouch: width === 390,
    })
    page.setDefaultTimeout(15000)
    const $ = (selector) => page.locator(selector)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const fits = async () =>
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        width + ' ' + page.url(),
      )
    const go = async (path) => assert.equal((await page.goto(path)).status(), 200, path)
    try {
      await go('/start/')
      const start = $('[data-primer-start]')
      assert.equal(await start.getAttribute('href'), '/start/0.07/')
      assert.deepEqual(
        await $('.g-index a').evaluateAll((cards) => cards.map((a) => a.pathname)),
        primer.map((q) => q.href),
      )
      await fits()
      await page.evaluate(() =>
        localStorage.setItem(
          'ae-progress-0.03',
          JSON.stringify({ quiz: true, visited: 1, note: '我的旧笔记' }),
        ),
      )
      await go('/start/')
      assert.match(await $('[data-primer-progress]').innerText(), /1 \/ 24/)
      assert.equal(new URL(await start.evaluate((a) => a.href)).pathname, '/start/0.07/')
      for (const [i, q] of primer.entries()) {
        await go(q.href)
        assert.equal(
          await $('.primer-toc .g-path a[aria-current="page"]').getAttribute('href'),
          q.href,
        )
        assert.equal(
          await $('[data-next]').getAttribute('href'),
          primer[i + 1]?.href ?? '/learn/1.01/',
        )
        assert.equal(await $('.g-check').getAttribute('data-track'), q.id)
        const target = await $('.story a.text-link').getAttribute('href')
        assert.equal(await $(target).count(), 1)
        await $('.primer-toc summary').click()
        await fits()
        if (!changes[q.id]) continue
        await $('.predict summary').click()
        assert.equal(await $('.predict p').isVisible(), true)
        await $('.story a.text-link').click()
        const lab = $('[data-primer-lab]')
        const verdict = lab.locator('.mini-results strong')
        const initial = await verdict.innerText()
        await lab.locator('[data-compare]').click()
        const [name, pattern] = changes[q.id]
        if (q.id === '0.07')
          await lab.locator('summary').filter({ hasText: '再看两种复杂方法' }).click()
        const toggle = lab.getByRole('button', { name, exact: true })
        await toggle.click()
        if (q.id !== '0.08') assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
        if (q.id === '0.09') {
          const emit = lab.getByRole('button', { name: '生成下一片' })
          await emit.click()
          await emit.click()
        }
        if (q.id === '0.01') await lab.getByRole('button', { name: '已受理，尚未批准' }).click()
        assert.match(await verdict.innerText(), pattern)
        assert.notEqual(await verdict.innerText(), initial)
        assert.ok((await lab.locator('.mini-previous').innerText()).includes(initial))
        await fits()
        await lab.locator('[data-reset]').click()
        assert.equal(await verdict.innerText(), initial)
        assert.equal(await lab.locator('.mini-previous').innerText(), '')
        if (q.id === '0.08' || q.id === '0.11') {
          const size = page.viewportSize()
          await page.setViewportSize({ width, height: 1280 })
          await lab.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
          await lab.screenshot({
            path: out + '/primer-' + q.id + '-' + width + '.png',
            animations: 'disabled',
          })
          await page.setViewportSize(size)
        }
        const check = $('.g-check')
        if (!i) {
          await check.getByRole('button', { name: q.no, exact: true }).click()
          await page.reload()
          assert.ok((await check.locator('[role=status]').innerText()).includes(q.no))
        }
        await check.getByRole('button', { name: q.yes, exact: true }).click()
        assert.match(await check.locator('[role=status]').innerText(), /判断正确/)
      }
      await go('/start/')
      assert.match(await $('[data-primer-progress]').innerText(), /9 \/ 24/)
      assert.equal(
        await page.evaluate(() => JSON.parse(localStorage.getItem('ae-progress-0.03')).note),
        '我的旧笔记',
      )
      assert.deepEqual(errors, [])
      console.log(width, '通识 24 讲顺序、旧进度、8 个演示的对照与复位、自测与错题回访通过')
    } finally {
      await page.close()
    }
  }
}
