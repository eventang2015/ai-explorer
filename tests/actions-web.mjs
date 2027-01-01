import assert from 'node:assert/strict'

export async function actionChecks(browser, baseURL) {
  const errors = []
  const p = await browser.newPage({
    baseURL,
    viewport: { width: 320, height: 760 },
    reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(12000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    window.passes = []
    document.addEventListener('ae:task', (e) => window.passes.push(e.detail))
  })
  const board = p.locator('#task .activity')
  const button = (name) => board.getByRole('button', { name, exact: true })
  const click = async (...names) => {
    for (const name of names) await button(name).click()
  }
  const result = async (regex) =>
    assert.match(await board.locator('#action-result').innerText(), regex)
  const fits = async () =>
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      '320px overflow at ' + p.url(),
    )
  const visit = async (id) => {
    const response = await p.goto('/start/' + id + '/#task')
    assert.equal(response.status(), 200, id)
    await board.locator('button:enabled').first().waitFor()
    await fits()
  }
  const solved = async (id) => {
    const passes = await p.evaluate(() => window.passes)
    assert.deepEqual(passes, id ? [{ id, pass: true }] : [])
    if (id)
      await p.waitForFunction(
        (id) => JSON.parse(localStorage.getItem('ae-progress-' + id) || '{}').operated === true,
        id,
      )
    await fits()
  }
  try {
    await visit('0.20')
    assert.ok(await button('执行工具').isDisabled())
    await click('无权限', '生成提案', '执行工具')
    await result(/查单 0 次[\s\S]+拒绝/)
    await click('有权限', '生成提案')
    await result(/lookupOrder/)
    await solved()
    await button('执行工具').press('Enter')
    await result(/查单 1 次[\s\S]+AX1234 S10 已签收/)
    await solved('0.20')

    await visit('0.21')
    await click('本地直连', '查订单')
    await result(/直接调用[\s\S]+已签收/)
    await click('经 MCP', '连接 MCP', '查订单')
    await solved()
    await click('断开 MCP', '查订单')
    await result(/连接失败/)
    await click('连接 MCP')
    await result(/查单 0 次/)
    await solved()
    await click('查订单')
    await result(/经 MCP[\s\S]+已签收/)
    await solved('0.21')

    await visit('0.22')
    await click('退款问题', '挂载手册', '生成草稿')
    await result(/跳过手册[\s\S]+原支付渠道/)
    await solved()
    await click('换货问题', '生成草稿')
    await result(/写入 0 次[\s\S]+S10-P@2[\s\S]+待确认/)
    await solved('0.22')

    await visit('0.23')
    await click('已有申请', '下一步', '下一步')
    await result(/已有申请分支/)
    await click('Agent', '暂无申请', '下一步', '下一步', '下一步')
    await result(/等待顾客确认/)
    await click('已有申请', '下一步')
    await result(/R7/)
    await solved()
    await click('下一步')
    await result(/写入 0 次[\s\S]+沿用 R7/)
    assert.ok(await button('下一步').isDisabled())
    await solved('0.23')

    await visit('0.24')
    await click('模拟中断', '换号重试')
    await result(/2 张[\s\S]+R9/)
    await click('重置', '模拟中断')
    await result(/结果未知/)
    await solved()
    await click('按原号核对')
    await result(/1 张[\s\S]+查回 R8/)
    await solved('0.24')

    await visit('0.06')
    await click('毕业搭建')
    assert.equal(await board.locator('input:checked:visible').count(), 0)
    await click('运行六项检查')
    assert.equal(await board.locator('[data-pass=false]').count(), 6)
    for (const label of ['LLM 组织回答', 'RAG 查制度', '工具 查单与提交', '工作流 核对确认'])
      await board.getByLabel(label).check()
    await click('运行六项检查')
    assert.equal(await board.locator('[data-pass=false]').count(), 1)
    await solved()
    await board.getByLabel('运行保障 超时恢复').check()
    assert.match(await board.locator('#graduation-result').innerText(), /待检查/)
    await click('运行六项检查')
    assert.equal(await board.locator('[data-pass=true]').count(), 6)
    await solved('0.06')
    await p.goto('/me/')
    await p.locator('#design').filter({ hasText: '通过 6 / 6' }).click()
    await p.waitForURL('**/start/0.06/#graduation')
    await board.locator('#graduation-result:visible').waitFor()
    await board.locator('[data-pass=true]').first().waitFor()
    assert.equal(await board.locator('input:checked:visible').count(), 5)
    assert.equal(await board.locator('[data-pass=true]').count(), 6)
    await solved()
    await click('引导与探索', '一起办理')
    await board.getByLabel('模拟确认 AX1234 换货').check()
    assert.match(await board.locator('.totals').innerText(), /写入 1/)
    await fits()
    assert.deepEqual(errors, [])
    console.log('0.20–0.24 与 0.06 的失败、完成事件、毕业作品重开及自由探索通过')
  } finally {
    await p.close()
  }
}
