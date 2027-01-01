import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { words, detail } from '../src/data/guide.ts'
import { quick, introPath } from '../src/data/quick.ts'
import { contrasts } from '../src/data/contrasts.ts'

export async function guideChecks(browser, baseURL, out, live = false) {
  mkdirSync(out, { recursive: true })
  const errors = []
  if (!live) {
    const cold = await browser.newPage({ baseURL })
    const { promise, resolve } = Promise.withResolvers()
    await cold.route('**/_astro/Assembly.*.js', async (route) => {
      await promise
      await route.continue()
    })
    const pending = cold.waitForRequest('**/_astro/Assembly.*.js', { timeout: 7500 })
    try {
      await cold.goto('/start/0.06/#assembly', { waitUntil: 'commit' })
      await pending
      const confirm = cold.getByLabel('模拟确认 AX1234 换货')
      const together = cold.getByRole('button', { name: '一起办理', exact: true })
      await together.waitFor()
      assert.ok(await together.isDisabled(), '脚本就绪前不能确认模拟换货')
      assert.equal(await cold.locator('.assembly :is(button,input,select):enabled').count(), 0)
      resolve()
      await together.click({ timeout: 7500 })
      await confirm.check({ timeout: 7500 })
      assert.match(await cold.locator('.totals').innerText(), /写入 1/)
      console.log('延迟加载组装台时控件保持禁用，就绪后首次确认有效')
    } finally {
      resolve()
      await cold.close()
    }
  }
  for (const width of [1440, 390]) {
    const touch = width < 600
    const p = await browser.newPage({
      baseURL,
      viewport: { width, height: touch ? 844 : 940 },
      hasTouch: touch,
    })
    p.setDefaultTimeout(live ? 45000 : 7500)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push([r.url(), r.status()])
    })
    const $ = (selector) => p.locator(selector)
    const button = (name) => p.getByRole('button', { name, exact: true })
    const click = async (name) => button(name).click()
    const shot = (name) =>
      p.screenshot({
        path: out + '/' + name + '-' + width + '.png',
        animations: 'disabled',
      })
    const fits = async () =>
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        'overflow ' + p.url() + ' ' + width,
      )
    const go = async (path) => {
      const response = await p.goto(path)
      assert.equal(response.status(), 200, path)
      await fits()
    }
    const answer = async () => {
      assert.equal(await $('.g-check [role=status]').innerText(), '')
      await $('.g-check [data-ok="0"]').click()
      assert.match(await $('.g-check [role=status]').innerText(), /再试一次/)
      await $('.g-check [data-ok="1"]').click()
      assert.match(await $('.g-check [role=status]').innerText(), /判断正确/)
    }
    await go('/')
    await $('.search').click()
    await $('#filter:focus').waitFor()
    assert.equal(await $('h1').innerText(), '站内搜索')
    assert.ok((await $('#filter').boundingBox()).y < 335)
    await $('#filter').fill('0.04')
    assert.ok(await $('.more-results a[href="/start/0.04/"]').isVisible())
    await $('#filter').fill('长期记忆')
    assert.ok(await $('.more-results a[href="/concepts/long-memory/"]').isVisible())
    await $('#filter').fill('rAg')
    for (const link of ['/concepts/rag/', '/start/0.04/', '/compare/#pair-5'])
      assert.ok(await $('.more-results a[href="' + link + '"]').isVisible(), link)
    await fits()
    await shot('search')
    await $('#filter').fill('a')
    await $('#show-all').click()
    assert.ok((await $('.more-results a:visible').count()) > 6)
    await $('#kind').selectOption('网页')
    assert.ok(await $('.more-results').isHidden())
    await $('#filter').fill('找不到的实验编号')
    assert.ok(await $('#empty').isVisible())
    await $('#reset-search').click()
    assert.equal(await $('.course-row:visible').count(), 170)
    await $('#filter').fill('RAG')
    await $('.more-results a[href="/concepts/rag/"]').click()
    await $('.explore a[href="/start/0.04/#evidence"]').click()
    const source = () => $('#evidence [data-source]').innerText()
    const reply = () => $('#evidence [data-answer]').innerText()
    await $('#evidence fieldset:enabled').waitFor()
    assert.match(await source(), /S10-P@1/)
    assert.doesNotMatch(await reply(), /外箱/)
    if (width === 1440) await p.setViewportSize({ width, height: 1800 })
    await $('#evidence').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await $('#evidence').screenshot({
      path: out + '/policy-' + width + '.png',
      animations: 'disabled',
    })
    if (width === 1440) await p.setViewportSize({ width, height: 940 })
    await p.getByLabel('只查生效条款').check()
    assert.match(await source(), /S10-P@2/)
    assert.match(await reply(), /外箱面单/)
    await click('换个说法')
    assert.match(await source(), /无可引用/)
    await p.getByLabel('补搜「破损」').check()
    assert.match(await source(), /S10-P@2/)
    await click('退款日期')
    assert.match(await source(), /S10-R@2/)
    assert.match(await reply(), /没有写到账日期/)
    assert.ok(await $('[data-extra]').isHidden())
    await fits()
    console.log(width, '跨栏目搜索、重置、过期条款、近义词和证据不足通过')
    await go('/')
    if (touch) await $('.menu-btn').click()
    await $('#main-menu a[href="/start/"]').click()
    await $('.g-index').waitFor()
    assert.equal(await $('.g-index a').count(), 24)
    await shot('start')
    for (let n = 1; n <= quick.length; n++) {
      await go(introPath(n))
      await $('html[data-gloss]').waitFor({ state: 'attached' })
      await $('.predict summary').click()
      if (n === 5) {
        await $('.tour').evaluate((el) => el.scrollIntoView())
        for (let k = 1; k < 9; k++) await click('继续推演 →')
        assert.match(await $('.stop:visible').innerText(), /建单 0 次/)
        await $('[data-point="4"]').click()
        assert.match(await $('.stop:visible').innerText(), /Harness/)
        assert.ok(
          await $('[data-point="4"]').evaluate(
            (b) => getComputedStyle(b).color === getComputedStyle(b.querySelector('small')).color,
          ),
        )
        await shot('tour')
      }
      await $('.walk button').filter({ hasText: '分步看' }).click()
      assert.equal(await $('.walk li:visible').count(), 1)
      await $('.walk button').filter({ hasText: '下一步' }).click()
      assert.equal(await $('.walk li:visible').count(), 2)
      await answer()
      await fits()
    }
    console.log(width, '快速入门六页通过')
    await go('/start/0.03/#memory')
    await $('html[data-gloss]').waitFor({ state: 'attached' })
    await p.evaluate(() => localStorage.setItem('independent-check', '保留'))
    await click('告诉助手单号')
    await click('同意保存邮件')
    const material = () => $('[data-material]').innerText()
    assert.match(await material(), /AX1234.*邮件/)
    await click('保留本轮材料')
    await click('会话 B')
    assert.doesNotMatch(await material(), /AX1234/)
    assert.match(await material(), /邮件/)
    await $('.recall input').uncheck()
    assert.doesNotMatch(await material(), /邮件/)
    assert.match(await $('[data-pref]').innerText(), /邮件/)
    await $('.recall input').check()
    await click('小陈')
    assert.doesNotMatch(await material(), /邮件|AX1234/)
    await click('小林')
    await click('会话 A')
    await click('同意保存短信')
    await $('#memory').evaluate((el) => el.scrollIntoView())
    await shot('memory')
    await p.reload()
    await p.getByText('短信', { exact: true }).waitFor()
    assert.doesNotMatch(await material(), /AX1234/)
    await click('撤回并删除')
    await p.reload()
    await $('fieldset:not([disabled])').first().waitFor()
    assert.doesNotMatch(await material(), /短信|邮件/)
    await click('清空记忆实验')
    assert.equal(await p.evaluate(() => localStorage.getItem('independent-check')), '保留')
    console.log(width, '短期隔离、跨会话、刷新、撤回和清空通过')
    await go('/start/0.06/#assembly')
    await click('一起办理')
    const totals = () => $('.totals').innerText()
    assert.match(await totals(), /写入 0/)
    await p.getByLabel('模拟确认 AX1234 换货').check()
    assert.match(await totals(), /写入 1/)
    await click('保留本次对照')
    await $('.toggles select').selectOption('2')
    assert.match(await totals(), /写入 0/)
    assert.match(await $('.compare-note').innerText(), /首次差异/)
    await click('从头看')
    await $('.assembly button').filter({ hasText: '下一步' }).click()
    await click('跳到最后一步')
    await click('直接查单')
    assert.match(await totals(), /查单 1/)
    await p.getByLabel('MCP · 接入服务').check()
    assert.match(await totals(), /查单 1/)
    await click('重置实验')
    await $('#assembly').evaluate((el) => el.scrollIntoView())
    await shot('assembly')
    await fits()
    await go('/concepts/')
    assert.equal(await $('[data-key]').count(), words.length)
    await shot('encyclopedia')
    for (const [name, id] of [
      ['mCp', 'mcp'],
      ['长期记忆', 'long-memory'],
      ['Skills', 'skill'],
      ['harness', 'harness'],
      ['RAG', 'rag'],
    ]) {
      await $('#query').fill(name)
      assert.ok(await $('[data-key="' + id + '"]').isVisible(), name)
    }
    await $('#query').fill('不存在这个术语')
    await $('#no-words button').click()
    await click('工具与协议')
    assert.equal(await $('[data-key]:visible').count(), words.filter((w) => w.group === 4).length)
    await click('全部')
    await $('[data-key="agent"]').click()
    await $('.one-minute').waitFor()
    await shot('agent')
    await go('/map/?part=mcp#wiring')
    await $('[data-edge="调用"]').click()
    await $('[data-edge="替代"]').click()
    assert.ok((await $('[data-from=mcp]:visible').count()) > 0)
    await $('[data-edge="组成"]').click()
    assert.equal(await $('.edge-list article:visible').count(), 3)
    await fits()
    await shot('wiring')
    await go('/compare/#pair-15')
    assert.equal(await $('.pair-list details').count(), contrasts.length)
    await $('#pair-15[open]').waitFor()
    await fits()
    for (const [path, name] of [
      ['/learn/5.01/', '检索增强生成'],
      ['/learn/6.04/', 'MCP'],
      ['/start/0.05/', 'Harness'],
    ]) {
      await go(path)
      await $('html[data-gloss]').waitFor({ state: 'attached' })
      const trigger = $('.g-term').filter({ hasText: name }).first()
      await trigger.scrollIntoViewIfNeeded()
      if (touch) await trigger.tap()
      else {
        await trigger.hover()
        await $('#explain:popover-open').waitFor()
        await p.keyboard.press('Escape')
        await trigger.focus()
        await p.keyboard.press('Enter')
      }
      await $('#explain:popover-open').waitFor()
      assert.ok((await $('#explain ol li').count()) >= 3)
      assert.equal(await $('a .g-term,code .g-term,.quiz .g-term,.boxlab .g-term').count(), 0)
      await fits()
      if (name === 'MCP') await shot('hint')
      await p.keyboard.press('Escape')
      await $('#explain:popover-open').waitFor({ state: 'detached' })
      assert.ok(await trigger.evaluate((el) => el === document.activeElement))
    }
    console.log(width, '组装、检索、辨析、图谱与术语浮层通过')
    for (const w of words.filter(
      (w) =>
        !live ||
        [
          'context',
          'rag',
          'agent',
          'skill',
          'mcp',
          'harness',
          'long-memory',
          'short-memory',
          'prompt',
        ].includes(w.id),
    )) {
      await go(detail(w.id))
      assert.equal(await $('h1').innerText(), w.name)
      await answer()
      await fits()
    }
    await $('.theme-btn').click()
    await go('/concepts/harness/')
    assert.equal(await $('html').getAttribute('data-theme'), 'dark')
    await shot('dark')
    if (!live)
      for (const w of [320, 768, 851, 920, 1081, 1321]) {
        await p.setViewportSize({ width: w, height: 880 })
        await fits()
        await go('/start/0.06/')
        await fits()
        await go('/concepts/')
      }
    await p.close()
    console.log(width, live ? '9 个核心词条' : '100 个词条', '自测、链接落点与布局通过')
  }
  assert.deepEqual(errors, [])
  console.log('GUIDE PASS', baseURL)
}
