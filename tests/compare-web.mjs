import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { pairs } from '../src/lib/contrast-lab.ts'

export async function compareChecks(browser, baseURL, out) {
  if (out) mkdirSync(out, { recursive: true })
  const p = await browser.newPage({
    baseURL,
    viewport: { width: 320, height: 820 },
    reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(15000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const go = async (path) => assert.ok((await p.goto(path)).ok(), path)
  const fits = async () =>
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      p.url(),
    )
  const click = async (...names) => {
    for (const name of names) await p.getByRole('button', { name, exact: true }).click()
  }
  const shot = async (name, selector) => {
    if (!out) return
    await p
      .locator(selector)
      .evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await p.screenshot({ path: out + '/' + name + '.png', animations: 'disabled' })
  }
  const open = async (id) => {
    const path = '/start/0.' + id + '/#task'
    if (p.url().endsWith(path)) await p.reload()
    else await go(path)
    await p.locator('.act-board:enabled').waitFor()
    await p.locator('.field-trial summary').click()
  }
  try {
    await go('/start/compare/')
    await p.locator('.contrast-main:enabled').waitFor()
    assert.equal(await p.locator('.contrast-select option').count(), 11)
    for (const pair of pairs) {
      await p.locator('.contrast-select select').selectOption(pair.key)
      await p.getByRole('heading', { name: pair.title, exact: true }).waitFor()
      const cells = p.locator('.contrast-flow p')
      const a = p.locator('.contrast-knobs input').first(),
        b = p.locator('.contrast-knobs input').last()
      assert.deepEqual(await cells.allTextContents(), pair.show(false, false))
      await a.check()
      assert.deepEqual(await cells.allTextContents(), pair.show(true, false))
      await click('保留当前对照')
      await b.check()
      assert.deepEqual(await cells.allTextContents(), pair.show(true, true))
      assert.ok(
        (await p.locator('.contrast-flow small').innerText()).includes(pair.show(true, false)[2]),
      )
      await a.uncheck()
      assert.deepEqual(await cells.allTextContents(), pair.show(false, true))
      await p.locator('.contrast-main summary').click()
      await fits()
      await click('重置实验')
      assert.equal(await p.locator('.contrast-knobs input:checked').count(), 0)
    }
    await shot('compare-mobile', '.contrast-book')
    await p.setViewportSize({ width: 1280, height: 900 })
    await p.locator('.contrast-book [href="#workflow-agent"]').click()
    await p.getByRole('heading', { name: 'Workflow 与 Agent' }).waitFor()
    await p.reload()
    await p.getByRole('heading', { name: 'Workflow 与 Agent' }).waitFor()
    await p.locator('.contrast-knobs input').first().check()
    await shot('compare-desktop', '.contrast-book')
    await p.setViewportSize({ width: 320, height: 820 })

    const trial = p.locator('.field-trial')
    await open('20')
    await click('含糊说明')
    assert.match(await trial.innerText(), /候选 · 查制度/)
    await click('制造并列')
    assert.match(await trial.innerText(), /并列/)
    await p.getByLabel('查单工具说明').fill('查询订单签收状态')
    assert.match(await trial.innerText(), /候选 · 查订单/)
    await fits()

    await open('21')
    await click('检查顺序')
    assert.match(await trial.innerText(), /缺少消息/)
    await trial.locator('.repair-lines button').nth(4).click()
    await click('补入 回应 #2', '检查顺序')
    assert.match(await trial.innerText(), /已修复/)
    await click('回应早到', '检查顺序')
    assert.match(await trial.innerText(), /顺序不符/)
    await trial.locator('.repair-lines button').nth(5).click()
    await click('下移一行', '检查顺序')
    assert.match(await trial.innerText(), /已修复/)
    await click('缺少就绪通知')
    await trial.locator('.repair-lines button').nth(2).click()
    await click('补入 notifications/initialized', '检查顺序')
    assert.match(await trial.innerText(), /已修复/)
    await fits()
    await shot('compare-protocol', '.field-trial')

    await open('22')
    await click('保存手册')
    assert.match(await trial.innerText(), /请填写/)
    await p.getByLabel('手册名称').fill('试验草稿')
    await p.getByLabel('操作顺序和回复模板').fill('核对 [单号]，引用 [条款]。然后说 [要求] [状态]')
    await click('保存手册', '换货 AX1234')
    assert.match(
      await trial.locator('.skill-sample').innerText(),
      /AX1234[\s\S]+S10-P@2[\s\S]+外箱面单/,
    )
    await open('22')
    await click('载入保存版', '换货 AX1235')
    assert.match(await trial.locator('.skill-sample').innerText(), /核对 AX1235/)
    await click('退款 AX1236')
    assert.match(await trial.locator('.skill-sample').innerText(), /跳过手册/)
    await fits()
    await click('删除保存版')
    assert.equal(await p.evaluate(() => localStorage.getItem('ae-example-handbook-v1')), null)

    await go('/start/0.23/#task')
    await click('Agent', '加载失败路线')
    assert.match(await p.locator('#action-result').innerText(), /拦截提交/)
    await click('撤回末步重选', '沿用原申请')
    assert.match(await p.locator('.act-ticket').first().innerText(), /拦截提交[\s\S]+沿用 R7/)
    await fits()
    await open('24')
    const choice = trial.locator('select')
    for (let i = 0; i < 6; i++) {
      await choice.selectOption(String(i))
      const sides = await trial.locator('section').allInnerTexts()
      assert.notEqual(sides[0].split('\n').slice(1).join(), sides[1].split('\n').slice(1).join())
      await fits()
    }
    await go('/start/0.05/#task')
    await click('反向追踪', '新音箱已寄出', '回看模型收到的材料', '换货手册')
    assert.match(await p.locator('[data-reverse]').innerText(), /换个来源/)
    await click('订单回执', '有原文支持')
    assert.match(await p.locator('[data-reverse]').innerText(), /再看原件/)
    await click('证据不足')
    assert.match(await p.locator('[data-reverse]').innerText(), /是否寄出仍待核实/)
    await click('需要拍外箱面单', '回看模型收到的材料', '有效制度', '有原文支持')
    assert.match(await p.locator('[data-reverse]').innerText(), /可保留原句/)
    await fits()
    await click('进入挑战')
    assert.ok(await p.locator('[data-point="1"]').isDisabled())
    assert.deepEqual(errors, [])
    console.log('概念对照 11 组 × 4 种状态与 18–23 讲操作复核通过')
  } finally {
    await p.close()
  }
}
