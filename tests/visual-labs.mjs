import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

export async function visualChecks(browser, baseURL, out, scope = 'all') {
  if (out) mkdirSync(out, { recursive: true })
  for (const width of [390, 1440]) {
    const p = await browser.newPage({
      baseURL,
      viewport: { width, height: width < 600 ? 844 : 960 },
      hasTouch: width < 600,
      reducedMotion: width < 600 ? 'reduce' : 'no-preference',
    })
    const errors = []
    p.on('pageerror', (err) => errors.push(err.message))
    p.setDefaultTimeout(9000)
    const $ = (s) => p.locator(s)
    const go = async (path) => {
      const response = await p.goto(path)
      assert.equal(response.status(), 200, path)
      const isBench = path.startsWith('/experiments/')
      await $(
        path.startsWith('/learn/')
          ? '.experiment'
          : isBench
            ? '.bench:enabled'
            : path.includes('0.04')
              ? '#evidence fieldset:enabled'
              : path.includes('0.05')
                ? '.tour'
                : '.assembly:enabled',
      )
        .first()
        .waitFor()
    }
    const press = async (name, selector = 'body') =>
      $(selector).getByRole('button', { name, exact: true }).click()
    const snap = async (name, selector) => {
      const box = $(selector)
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        'overflow ' + name + ' ' + width,
      )
      assert.ok(
        await box.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
        'panel overflow ' + name + ' ' + width,
      )
      if (out)
        await box.screenshot({ path: out + '/' + name + '-' + width + '.png', animations: 'disabled' })
    }
    const match = async (selector, expect) => assert.match(await $(selector).innerText(), expect)
    try {
      if (scope !== 'lessons') {
        await go('/start/0.04/#evidence')
        await match('[data-picked]', /S10-P@1/)
        await $('[data-current]').check()
        await match('[data-picked]', /S10-P@2/)
        await match('[data-selected] [data-hits]', /换货.*拍/)
        await press('换个说法')
        await match('[data-picked]', /无/)
        await $('[data-expand]').check()
        await match('[data-picked]', /S10-P@2/)
        await snap('evidence', '#evidence')
        await go('/start/0.05/')
        await $('[data-point="5"]').click()
        await match('.stop:visible', /MCP/)
        await match('.stop:visible .tour-facts', /查单 0 次/)
        await press('继续推演 →')
        await match('.stop:visible .tour-facts', /查单 1 次/)
        await snap('tour', '.tour')
        await go('/start/0.06/#assembly')
        assert.equal(await $('.assembly .toggles:visible').count(), 0)
        for (const [i, re] of [
          /无法确认/,
          /外箱面单/,
          /AX1234.*已签收/,
          /已签收/,
          /沿用原申请/,
          /等待你确认/,
        ].entries()) {
          if (i) await $('.ga-path button').nth(i).click()
          if (i === 5) await match('.ga-output', /已达步数上限/)
          await $('.ga-action').click()
          await match('.ga-output strong', re)
          await match('.ga-stats', /写入 0/)
        }
        await p.getByLabel('模拟本人确认本次换货').check()
        await match('.ga-stats', /写入 1/)
        await snap('assembly', '.guided-assembly')
        await press('用这套设置自由探索')
        await match('.totals', /写入 1/)
        await $('.toggles select').selectOption('2')
        await match('.totals', /写入 0/)
        if (width < 600) {
          await match('.ga-free-pin', /写入 0/)
          const pos = await $('.ga-free-pin').boundingBox()
          assert.ok(pos.y >= 0 && pos.y + pos.height < 844, 'free panel must stay in view')
        }
        await press('返回六步引导')
        await press('一起办理')
        await p.getByLabel('模拟确认 AX1234 换货').check()
        await match('.totals', /写入 1/)
        await go('/experiments/graph/')
        await press('第一跳 · 找批次')
        assert.equal(await $('[data-traced=true]').count(), 1)
        await press('第二跳 · 找同批单')
        assert.equal(await $('[data-traced=true]').count(), 3)
        await snap('graph', '.bench')
        await press('移除错误边')
        assert.equal(await $('[data-traced=true]').count(), 2)
        assert.equal(await $('[data-node=AX3]').getAttribute('data-batch'), '蓝批')
        await press('AX3')
        await match('.lab-readout', /没有其他记录/)
        await go('/experiments/agent/')
        assert.equal(await $('[data-route=recommended]').count(), 0)
        await press('查询超时，结果未知')
        await press('请顾客确认后申请')
        assert.equal(await $('[data-route=mismatch]').count(), 1)
        assert.match(await $('[data-route=recommended]').textContent(), /保留原请求号核对/)
        await snap('agent', '.bench')
        await go('/experiments/harness/')
        await $('.bench input').uncheck()
        for (const name of ['执行下一步', '中断并恢复', '切换模型', '执行下一步']) await press(name)
        await match('.ae-cost', /查订单[\s\S]*查订单/)
        await match('.lab-readout', /预算已耗尽/)
        await snap('harness', '.bench')
        console.log(width, '导读、六步组装与自由模式、关系边、预算恢复、选路通过')
      }
      if (scope !== 'guide') {
        await go('/learn/1.01/')
        await $('#lab-1 button[aria-pressed]').first().click()
        await match('#lab-1 .summary', /程序返回.*换货/)
        await press('改口 A', '#lab-1')
        assert.equal(await $('#lab-1 .summary').count(), 0)
        await $('#lab-2 label')
          .filter({ hasText: /^不想换$/ })
          .click()
        await match('#lab-2 .summary', /第 3 位不同/)
        await press('只看数字', '#lab-2')
        await press('恢复两列和原句', '#lab-2')
        await match('#lab-2 .summary', /向量相同/)
        await $('#lab-3 .expand-lab').click()
        assert.equal(await $('#lab-3 .prediction').count(), 0)
        await $('#lab-3 select[aria-label=速度]').selectOption('2')
        await press('开始训练', '#lab-3')
        await $('.vote-read button').first().waitFor()
        await match('.vote-read', /4 \/ 5/)
        const counts = async () => $('.votes i').evaluateAll((all) => all.map((el) => el.style.width))
        assert.deepEqual(await counts(), ['0%', '40%'])
        await snap('fifth', '.workbench')
        await press('换货', '.vote-read')
        assert.deepEqual(await counts(), ['20%', '40%'])
        await press('继续播放', '.vote-play')
        await $('.prediction').waitFor()
        await match('.prediction', /退款/)
        await press('重播', '.controls')
        await press('暂停', '.vote-play')
        await press('跳到结果', '.vote-play')
        await match('.prediction', /退款/)
        await p.keyboard.press('Escape')
        for (const id of ['1.02', '1.03', '1.05', '1.06', '1.08', '1.09']) {
          await go('/learn/' + id + '/')
          const range = async (i, n) => $('.fxlab input[type=range]').nth(i).fill(String(n))
          if (id === '1.02') {
            await range(2, 1.5)
            await match('.fx-result', /当前总分 0.5/)
            assert.equal(await $('[data-amount]').nth(2).getAttribute('data-amount'), '1.5')
          }
          if (id === '1.03') {
            await press('走一步', '.fxlab')
            assert.equal(await $('[data-ball=B]').getAttribute('cx'), '251')
            await press('走一步', '.fxlab')
            assert.equal(await $('[data-ball=B]').getAttribute('cx'), '75')
            assert.equal(await $('[data-ball=B]').getAttribute('cy'), String(127 - 400 / 9))
          }
          if (id === '1.05') {
            await press('哈哈哈', '.fxlab')
            await press('合并一轮', '.fxlab')
            await match('.fxlab', /数到 2 处 · 实际合并 1 处/)
          }
          if (id === '1.06') {
            await $('.fxlab input[type=checkbox]').check()
            await range(0, 4)
            assert.equal(await $('[data-zone]').count(), 2)
            await match('.fx-result', /落在两个圈外/)
            await range(0, 3)
            await match('.fx-result', /落在门槛内/)
          }
          if (id === '1.08') {
            await range(1, 1)
            const w = async () =>
              $('[data-share]').evaluateAll((all) => all.map((el) => el.dataset.share))
            assert.deepEqual(await w(), ['0.5', '0.5'])
            await range(3, 0)
            assert.deepEqual(await w(), ['0.5', '0.5'])
            await match('.fxlab', /输出 ≈ \[0, 0.5\]/)
          }
          if (id === '1.09') {
            await press('跟踪 摔坏', '.fxlab')
            await match('.fx-pass', /\[4.5, 0\]/)
            await press('值 V', '.fxlab')
            await press('摔坏', '.fxlab')
            await range(0, 0)
            await match('.fx-pass', /\[1.5, 0\]/)
            await $('.fx-pass button').last().click()
            await match('[aria-label="Transformer 局部推演"] .fx-result', /新的表示/)
          }
          await snap(id, '.fxlab')
        }
        console.log(width, '投票停点、预测、重置和六项数学图示通过')
      }
      assert.deepEqual(errors, [])
    } finally {
      await p.close()
    }
  }
}
if (import.meta.main) {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
  try {
    await visualChecks(
      browser,
      process.argv[2] || 'http://127.0.0.1:4326',
      process.argv[3],
      process.argv[4],
    )
  } finally {
    await browser.close()
  }
}
