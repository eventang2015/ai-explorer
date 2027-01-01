// BROWSER_CHANNEL=chrome node tests/inside-tiny-web.mjs http://127.0.0.1:4326/
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

export async function tinyChecks(browser, baseURL, out) {
  mkdirSync(out, { recursive: true })
  for (const width of [320, 1280]) {
    const p = await browser.newPage({ baseURL, viewport: { width, height: 860 } })
    p.setDefaultTimeout(12000)
    const root = p.locator('#experiment')
    const micro = root.locator('.micro-train').filter({ hasText: '连续实验' })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const go = async (id) => {
      await p.goto('/start/' + id + '/')
      await root.locator('[data-reset]:enabled').waitFor()
    }
    const open = async (s) => root.locator('summary').filter({ hasText: s }).first().click()
    const click = async (...labels) => {
      for (const name of labels) await root.getByRole('button', { name, exact: true }).click()
    }
    const assertText = async (regex, el = root) => assert.match(await el.innerText(), regex)
    const fits = async () =>
      assert.ok(
        await root.evaluate(
          (r) =>
            r.scrollWidth <= r.clientWidth + 1 &&
            document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
        p.url(),
      )
    try {
      await go('0.14')
      await open('多调两个数')
      await click('不换了，退钱')
      await root.getByRole('slider', { name: '不字权重' }).press('Home')
      await assertText(/合计 0 · 退款 · 分对了/)
      await fits()

      await go('0.08')
      await open('过拟合实验')
      await click('从头练十次')
      await assertText(/新卡误差 2\.56/)
      await root.getByRole('checkbox', { name: '把颜色也交给模型' }).uncheck()
      await click('从头练十次')
      await assertText(/新卡误差 0\.039/)
      await open('连续实验')
      await click('已经', '学习 1 步')
      await assertText(/得分 0\.15/, micro)
      await click('学习 20 步', '冻结并续写')
      await fits()

      await go('0.15')
      await open('本机实测')
      await click('S10 音箱，订单 AX1234', ...Array(4).fill('解码下一片'))
      await assertText(/等后面的字节/)
      await click('全部解码')
      await assertText(/13\/13 片 · S10 音箱/)
      await fits()

      await go('0.09')
      await open('四步看注意力')
      await click('合并信息')
      await assertText(/偏蓝/)
      await click('耳机什么颜色？')
      await assertText(/偏红/)
      await open('连续实验')
      await assertText(/已载入/, micro)
      await click('接一片', '接一片', '接一片')
      await assertText(/续写结果 · 换货申请已经提交/, micro)
      await click('取消申请', '接一片')
      await assertText(/取消申请已经/, micro)
      await click('换货进度')
      await assertText(/没见过这个前文/, micro)
      await fits()

      await go('0.02')
      await open('第三层')
      await assertText(/exp\(/)
      await open('连续实验')
      await click('换货申请已经', '按位置抽签')
      await assertText(/将接上「撤销」/, micro)
      await micro.getByRole('slider', { name: '微型模型温度' }).press('Home')
      await assertText(/将接上「提交」/, micro)
      await fits()
      await p.setViewportSize({
        width,
        height: Math.ceil((await micro.boundingBox()).height) + 450,
      })
      await micro.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await micro.screenshot({ path: out + '/tiny-' + width + '.png', animations: 'disabled' })
      await click('解冻重练')
      await micro.getByRole('combobox', { name: '换货申请已经提交的样本数' }).selectOption('0')
      await click('学习 20 步', '冻结并续写', '换货申请已经')
      await assertText(/将接上「撤销」/, micro)
      assert.deepEqual(errors, [])
      console.log(width, '多参数、留出测试、解码、注意力、跨三课冻结续写及温度复核通过')
    } finally {
      await p.close()
    }
  }
}
if (import.meta.main) {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
  try {
    await tinyChecks(browser, process.argv[2] || 'http://127.0.0.1:4326/', '.local/review8a')
  } finally {
    await browser.close()
  }
}
