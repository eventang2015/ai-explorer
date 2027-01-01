import { readFile } from 'node:fs/promises'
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

    const box = (label) => board.getByRole('checkbox', { name: label, exact: true })
    await click('有权限', '错单 AX1239', '生成提案', '执行工具')
    await result(/查单 0 次[\s\S]+不一致/)
    await click('缺少单号', '生成提案', '执行工具')
    await result(/查单 0 次[\s\S]+缺少单号/)
    await click('正确单号', '生成提案')
    await result(/调用单[\s\S]+AX1234/)
    await solved()
    await button('执行工具').press('Enter')
    await result(/查单 1 次[\s\S]+AX1234 S10 已签收/)
    await solved('0.20')

    await visit('0.21')
    await click('本地直连', '查订单')
    await result(/直接调用[\s\S]+已签收/)
    const wires = board.locator('svg path')
    assert.equal(await wires.count(), 6)
    await board.getByLabel('应用数').selectOption('3')
    assert.equal(await wires.count(), 9)
    await click('统一适配')
    assert.equal(await wires.count(), 6)
    await click('手动接线')
    assert.equal(await wires.count(), 9)
    await click('经 MCP', '连接 MCP', '查订单')
    assert.equal(await wires.count(), 6)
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
    await board.getByLabel('适用分类').selectOption('退款')
    await board.getByLabel('附加提醒').fill('核对退款渠道')
    await click('生成草稿')
    await result(/命中退款手册[\s\S]+核对退款渠道/)
    await click('换货问题')
    await board.getByLabel('适用分类').selectOption('换货')
    await box('列出条款编号').uncheck()
    await click('生成草稿')
    assert.doesNotMatch(await board.locator('#action-result').innerText(), /S10-P@2/)
    await solved()
    await board.getByLabel('附加提醒').fill('请检查面单')
    await box('列出条款编号').check()
    await click('生成草稿')
    await result(/写入 0 次[\s\S]+S10-P@2[\s\S]+待确认[\s\S]+请检查面单/)
    await solved('0.22')

    await visit('0.23')
    await click('已有申请', '下一步', '下一步')
    await result(/沿用 R7/)
    await click('Agent', '暂无申请', '查订单', '查制度', '请顾客确认')
    await result(/等待顾客确认/)
    await click('查单超时', '查订单', '转人工核实')
    await result(/保留未知状态/)
    await click('已有申请', '沿用原申请')
    await result(/缺少可核实/)
    await click('直接提交', '查订单')
    await result(/步数用完/)
    assert.ok(await button('沿用原申请').isDisabled())
    await click('从头推演', '查订单')
    await result(/R7/)
    await solved()
    await click('沿用原申请')
    await result(/写入 0 次[\s\S]+沿用 R7/)
    assert.ok(await button('查订单').isDisabled())
    await solved('0.23')

    await visit('0.24')
    await click('模拟中断', '换号重试')
    await result(/1 张[\s\S]+禁止重复/)
    await box('拦住换号提交').uncheck()
    await click('模拟中断', '换号重试')
    await result(/2 张[\s\S]+R9/)
    await box('拦住换号提交').check()
    await box('发出前保存编号').uncheck()
    await click('模拟中断', '按原号核对')
    await result(/没有保存/)
    await box('发出前保存编号').check()
    await box('回查服务可用').uncheck()
    await click('模拟中断', '按原号核对', '按原号核对')
    await result(/已到上限/)
    assert.ok(await button('按原号核对').isDisabled())
    await box('最多核对两次').uncheck()
    await click('模拟中断', '按原号核对', '按原号核对', '按原号核对')
    await result(/已核对 3 次/)
    await box('最多核对两次').check()
    await box('回查服务可用').check()
    await click('模拟中断')
    await result(/结果未知/)
    await solved()
    await click('按原号核对')
    await result(/1 张[\s\S]+查回 R8/)
    await solved('0.24')

    await visit('0.06')
    await click('毕业搭建')
    const checks = board.locator('#graduation-result')
    assert.equal(await board.locator('input:checked:visible').count(), 0)
    await click('给点提示', '再给一步', '收起提示', '检查当前方案')
    assert.equal(await board.locator('[data-pass=false]').count(), 1)
    const labels = [
      'LLM 组织回答',
      'RAG 查制度',
      '工具 查单与提交',
      '工作流 核对确认',
      '运行保障 超时恢复',
      '允许查单',
      '允许提交',
    ]
    for (const label of labels.slice(0, 2)) await box(label).check()
    await box('允许查单').check()
    await click('检查当前方案')
    assert.match(await checks.innerText(), /通过 0 \/ 3/)
    await box('允许查单').uncheck()
    await click('检查当前方案')
    assert.match(await checks.innerText(), /通过 1 \/ 3/)
    await click('授权查单')
    for (const label of ['工具 查单与提交', '允许查单']) await box(label).check()
    await click('检查当前方案')
    assert.match(await checks.innerText(), /通过 2 \/ 3/)
    await click('办理换货')
    const optional = ['手册 指导草拟', '记忆 找回单号', 'MCP 接入服务', 'Agent 动态选路']
    for (const label of [...labels, ...optional]) await box(label).check()
    await click('检查当前方案')
    assert.match(await checks.innerText(), /通过 2 \/ 3/)
    assert.match(await board.locator('[data-pass=false]').innerText(), /组件预算/)
    await solved()
    for (const label of optional) await box(label).uncheck()
    assert.match(await checks.innerText(), /待检查/)
    await click('检查当前方案')
    assert.equal(await board.locator('[data-pass=true]').count(), 8)
    assert.match(await checks.innerText(), /通过 3 \/ 3/)
    await solved('0.06')
    await board.getByLabel('我的取舍 · 办理换货（可选）').fill('让原请求编号跟着申请走')
    await board.getByText('比较三套方案', { exact: true }).click()
    assert.equal(await board.locator('.act-compare strong').count(), 3)
    await solved('0.06')
    for (const [name, expect] of [
      ['下载当前架构图', /<svg[\s\S]+办理换货[\s\S]+运行保障/],
      ['下载三套方案报告', /通过 3 \/ 3[\s\S]+让原请求编号跟着申请走[\s\S]+R8/],
    ]) {
      const [file] = await Promise.all([p.waitForEvent('download'), click(name)])
      assert.match(await readFile(await file.path(), 'utf8'), expect)
    }
    await p.goto('/me/')
    await p.locator('#design').filter({ hasText: '3 / 3' }).click()
    await p.waitForURL('**/start/0.06/#graduation')
    await board.locator('#graduation-result:visible').waitFor()
    await board.locator('[data-pass=true]').first().waitFor()
    assert.equal(await board.locator('input:checked:visible').count(), 7)
    assert.equal(
      await board.getByLabel('我的取舍 · 办理换货（可选）').inputValue(),
      '让原请求编号跟着申请走',
    )
    assert.equal(await board.locator('[data-pass=true]').count(), 8)
    await solved()
    await click('引导与探索', '一起办理')
    await board.getByLabel('模拟确认 AX1234 换货').check()
    assert.match(await board.locator('.totals').innerText(), /写入 1/)
    await fits()
    await p.evaluate(() =>
      localStorage.setItem(
        'ae-progress-0.06',
        JSON.stringify({
          operated: true,
          design: JSON.stringify({
            version: 1,
            parts: ['llm', 'rag', 'tool', 'workflow', 'harness'],
            tested: true,
          }),
        }),
      ),
    )
    await p.reload()
    await board.getByText(/已保留旧版换货设计/).waitFor()
    assert.equal(await board.locator('input:checked:visible').count(), 5)
    assert.match(await checks.innerText(), /通过 0 \/ 3/)
    await solved()
    assert.deepEqual(errors, [])
    console.log('0.20–0.24 与 0.06 的失败、完成事件、三套作品下载、重开、旧档与自由探索通过')
  } finally {
    await p.close()
  }
}
