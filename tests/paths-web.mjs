import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
export async function pathChecks(browser, baseURL, out) {
  mkdirSync(out, { recursive: true })
  const cold = await browser.newPage({ baseURL })
  const block = Promise.withResolvers()
  try {
    await cold.route('**/_astro/Check.*.js', async (route) => {
      await block.promise
      await route.continue()
    })
    const pending = cold.waitForRequest('**/_astro/Check.*.js')
    await cold.goto('/start/0.07/#check', { waitUntil: 'commit' })
    await pending
    const correct = cold.locator('.g-check [data-ok="1"]')
    await correct.waitFor()
    assert.ok(await correct.isDisabled())
    block.resolve()
    await correct.click()
    assert.match(await cold.locator('.g-check [role=status]').innerText(), /判断正确/)
    await cold.goto('/me/')
    assert.match(await cold.locator('#guide-count').innerText(), /1 \/ 12/)
    console.log('直达通识自测时等待脚本，首次操作能够入库')
  } finally {
    block.resolve()
    await cold.close()
  }
  for (const width of [390, 1440]) {
    const p = await browser.newPage({
      baseURL,
      viewport: { width, height: width < 600 ? 844 : 920 },
      hasTouch: width < 600,
    })
    p.setDefaultTimeout(15000)
    const $ = (s) => p.locator(s)
    const go = async (path) => assert.ok((await p.goto(path)).ok(), path)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const fit = async () =>
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        p.url(),
      )
    const snap = async (name) => {
      await fit()
      await p.screenshot({ path: out + '/' + name + '-' + width + '.png' })
    }
    try {
      await go('/')
      await $('.try-examples button:enabled').first().waitFor()
      await snap('home')
      assert.match(await $('.try-result').innerText(), /换货.*退款[\s\S]*分错/)
      await $('.try-examples button').nth(1).click()
      assert.match(await $('.try-result').innerText(), /换货.*换货/)
      assert.match(await $('.vector').innerText(), /1, 1/)
      await $('.try-examples button').last().click()
      assert.match(await $('.vector').innerText(), /0, 0/)
      await $('.home-demo input').fill('坏了能换吗')
      assert.match(await $('.try-result').innerText(), /换货[\s\S]*自己核对/)
      await $('.try-result a').click()
      await $('#lab-1 .experiment').waitFor()
      await go('/paths/#project')
      assert.equal(await $('.topic[data-lesson]').count(), 70)
      const selects = $('.sample select')
      await selects.last().selectOption('0')
      assert.match(await $('#difference').innerText(), /同一个/)
      await selects.last().selectOption('8')
      assert.match(await $('.sample').last().innerText(), /恢复后/)
      await snap('project')
      await $('a[data-lesson="1.01"]').evaluate((a) => (a.closest('details').open = true))
      await $('a[data-lesson="1.01"]').click()
      await $('#by-step[aria-pressed=true]').waitFor()
      assert.match(await $('.step-tools').innerText(), /1 \/ 7/)
      await $('#next-step').click()
      await $('#lab-1 input').first().fill('测试修改')
      await $('#next-step').click()
      await $('#prev-step').click()
      assert.equal(await $('#lab-1 input').first().inputValue(), '测试修改')
      await go('/')
      await $('#start[href*="principles"]').click()
      await $('#lab-1 .experiment').waitFor()
      assert.match(await $('.step-tools').innerText(), /2 \/ 7/)
      await p.evaluate(() => (location.hash = '#lab-3'))
      await $('#lab-3 .experiment').waitFor()
      assert.match(await $('.step-tools').innerText(), /5 \/ 7/)
      await $('.vote-check button').first().click()
      assert.match(await $('.vote-check [role=status]').innerText(), /换货票/)
      await $('.vote-check button').nth(1).click()
      assert.match(await $('.vote-check [role=status]').innerText(), /对象不同/)
      await $('#all-steps').click()
      assert.equal(await $('article > h2:visible').count(), 12)
      await $('.predict label').filter({ hasText: '按最新一票' }).click()
      await $('.predict button').click()
      await go('/me/')
      await $('#review a[href$="#predict"]').click()
      await $('.review-prompt').waitFor()
      assert.match(await $('.review-prompt').innerText(), /按最新一票[\s\S]*打平/)
      await $('.review-prompt a').first().click()
      await p.waitForURL(/#lab-3$/)
      await $('.predict label').filter({ hasText: '双方各两票' }).click()
      await $('.predict button').click()
      await go('/learn/1.03/?steps#lab-1')
      await $('.math summary').click()
      assert.match(await $('.math').innerText(), /导数/)
      await go('/learn/1.12/?path=principles&steps')
      await $('nav[data-route] a').last().click()
      assert.match(p.url(), /learn\/2.01\//)
      await go('/learn/2.03/?path=principles&steps')
      await $('p.primer-tip').waitFor()
      await fit()
      await go('/courses/?search')
      for (const [q, href] of [
        ['AI 入门', '/start/'],
        ['不写代码', '/paths/#principles'],
        ['零基础', '/start/'],
        ['怎么用 AI', '/start/'],
        ['如何入门RAG', '/concepts/rag/'],
      ]) {
        await $('#filter').fill(q)
        assert.equal(await $('.more-results a:visible').first().getAttribute('href'), href, q)
      }
      await go('/start/0.07/')
      await $('.g-check [data-ok="0"]').click()
      await go('/')
      await $('#start[href="/start/0.07/"]').waitFor()
      await go('/experiments/graph/')
      await $('.bench:enabled').waitFor()
      await go('/me/')
      assert.match(await $('#workshop-count').innerText(), /0 \/ 8/)
      await $('#review a[href="/start/0.07/#check"]').click()
      await $('.g-check [data-ok="1"]').click()
      assert.match(await $('.g-check [role=status]').innerText(), /判断正确/)
      await go('/experiments/graph/')
      await p.getByRole('button', { name: '第二跳 · 找同批单' }).click()
      await go('/')
      await $('#start[href="/experiments/graph/"]').waitFor()
      await go('/me/')
      assert.match(await $('#workshop-count').innerText(), /1 \/ 8/)
      assert.equal(await $('#review a').count(), 0)
      await snap('progress')
      const [file] = await Promise.all([p.waitForEvent('download'), $('#backup').click()])
      await p.evaluate(() => localStorage.clear())
      await go('/me/')
      p.once('dialog', (d) => d.accept())
      await $('#restore').setInputFiles(await file.path())
      await p.getByText('导入完成。', { exact: true }).waitFor()
      assert.match(await $('#workshop-count').innerText(), /1 \/ 8/)
      assert.equal(await $('#recent').getAttribute('href'), '/experiments/graph/')
      await $('#restore').setInputFiles({
        name: 'bad.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify({ version: 1, items: { 1.01: { step: -1 } } })),
      })
      await p.getByText(/无法读取备份/).waitFor()
      assert.deepEqual(errors, [])
      console.log(width, '首页反例、路线、分步锚点、错题回看、跨模块续学与备份通过')
    } finally {
      await p.close()
    }
  }
}
