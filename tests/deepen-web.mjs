import { primer } from '../src/data/primer.ts'
import { independent } from '../src/data/independent.ts'
import { stops, needs } from '../src/data/stops.ts'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

export async function deepenChecks(browser, baseURL, out) {
  mkdirSync(out, { recursive: true })
  const p = await browser.newPage({
    baseURL,
    viewport: { width: 320, height: 780 },
    hasTouch: true,
  })
  const $ = (s) => p.locator(s)
  const errors = []
  p.setDefaultTimeout(15000)
  p.on('pageerror', (e) => errors.push(String(e)))
  const go = async (path) => assert.ok((await p.goto(path)).ok(), path)
  const fits = async () =>
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      p.url(),
    )
  async function tryOne(root, q, help) {
    const check = root.locator('.grade')
    await root.locator('fieldset:enabled').waitFor()
    await check.click()
    assert.match(await root.locator('[role=status]').innerText(), /空位/)
    if (help) await root.getByText('我不确定', { exact: true }).click()
    if (q.kind === 'match') {
      for (const [i, n] of q.answer.entries())
        await root.locator('select').nth(i).selectOption(String(n))
    } else for (const n of q.answer) await root.locator('[data-item="' + n + '"]').press('Enter')
    await check.click()
    assert.match(
      await root.locator('[role=status]').innerText(),
      help ? /已借提示通过/ : /首次答对/,
    )
    await fits()
  }
  try {
    for (const [n, item] of primer.entries()) {
      await go(item.href + '#solo')
      await $('#solo fieldset:enabled').waitFor()
      await $('#check summary').click()
      await $('#check details a').waitFor()
      if (!n) {
        await $('#solo [data-item="2"]').click()
        await $('#solo .grade').click()
        assert.match(await $('#solo [role=status]').innerText(), /再试/)
        await go('/me/#map')
        await $('#review a[href$="#solo"]').click()
        await $('#solo fieldset:enabled').waitFor()
        assert.match(await $('#solo [data-history]').innerText(), /未通过/)
      }
      await tryOne($('#solo'), independent[item.id], n === 0)
      const review = stops[item.id]
      if (review) await tryOne($('#review-stop'), review, false)
      await $('[data-focus]').click()
      await $('#task[data-full] [data-snapshot]').waitFor()
      if (item.id === '0.04') {
        await $('[data-disconnect]').check()
        await $('[data-snapshot]').filter({ hasText: '没查到' }).waitFor()
        await $('[data-disconnect]').uncheck()
        await $('[data-current]').check()
        await $('#evidence').getByText('换个说法', { exact: true }).click()
        assert.match(await $('[data-answer]').innerText(), /没查到/)
        await $('[data-semantic]').check()
        assert.match(await $('[data-selected] [data-hits]').innerText(), /0.9 × 1/)
        assert.match(await $('[data-packed]').textContent(), /外箱面单/)
        await $('[data-cut]').check()
        assert.doesNotMatch(await $('[data-packed]').textContent(), /面单/)
        assert.equal(await $('#task[data-done]').count(), 0)
      }
      if (item.id === '0.03') {
        const lab = $('.memory-lab')
        await lab.getByText('同意保存邮件', { exact: true }).click()
        await lab.locator('.recall input').uncheck()
        assert.match(await lab.locator('.flow-chips').innerText(), /本轮不读/)
        await lab.locator('.recall input').check()
        await lab.getByText('同意保存短信', { exact: true }).click()
        assert.match(await lab.locator('[data-material]').innerText(), /短信/)
        await lab.getByText('撤回并删除', { exact: true }).click()
        assert.doesNotMatch(await lab.locator('[data-material]').innerText(), /短信/)
      }
      await $('[data-snapshot]').click()
      assert.ok(await p.evaluate(() => !!document.activeElement.closest('.activity')), item.id)
      await fits()
    }
    await go('/start/#reviews')
    await $('[data-depth]').filter({ hasText: '24 / 24' }).waitFor()
    assert.match(await $('[data-depth]').innerText(), /5 \/ 5/)
    await $('#select-tech fieldset:enabled').waitFor()
    for (let n = 0; n < 10; n++) {
      const label = await $('#select-tech label').innerText()
      const i = needs.findIndex(([title]) => label.includes(title))
      assert.ok(i >= 0)
      await $('#select-tech select').selectOption(String((i + 1) % 10))
      assert.match(await $('#select-tech [role=status]').innerText(), /再想想/)
      await $('#select-tech select').selectOption(String(i))
      assert.match(await $('#select-tech [role=status]').innerText(), /选对了/)
      await $('#select-tech .grade').click()
    }
    assert.match(await $('#select-tech .eyeline').innerText(), /10 \/ 10/)
    await fits()
    await go('/me/#map')
    await $('#map[aria-busy=false]').waitFor()
    assert.match(await $('#depth').innerText(), /24 \/ 24.*借提示 1 讲.*5 \/ 5/)
    assert.equal(await $('[data-result=完成]').count(), 0)
    const [dl] = await Promise.all([p.waitForEvent('download'), $('#backup').click()])
    await p.evaluate(() => localStorage.clear())
    await p.reload()
    await $('#map[aria-busy=false]').waitFor()
    p.once('dialog', (d) => d.accept())
    await $('#restore').setInputFiles(await dl.path())
    await $('#depth').filter({ hasText: '24 / 24' }).waitFor()
    assert.match(await $('#depth').innerText(), /借提示 1 讲.*5 \/ 5/)
    await fits()
    assert.deepEqual(errors, [])
    console.log(
      '320px · 24 个独立挑战、五次复习、十项技术选择、移动结果、记忆与向量、错题和恢复通过',
    )
  } catch (e) {
    console.error(p.url(), errors)
    await p.screenshot({ path: out + '/error.png' })
    throw e
  } finally {
    await p.close()
  }
}
