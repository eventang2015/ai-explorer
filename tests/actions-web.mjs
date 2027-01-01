import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function runAction(lab, id) {
  const click = async (...names) => {
    for (const name of names) await lab.getByRole('button', { name, exact: true }).click()
  }
  if (id === '0.20') return click('查订单', '生成提案', '执行工具')
  if (id === '0.21')
    return click('查订单', '连接 MCP', ...Array(5).fill('下一条消息'), '查订单', '下一条消息')
  if (id === '0.22') {
    await lab.getByLabel('适用分类').selectOption('换货')
    for (const name of ['列出条款编号', '等待顾客确认'])
      await lab.getByRole('checkbox', { name, exact: true }).check()
    return click('挂载手册', '生成草稿', '检查冲突')
  }
  if (id === '0.23')
    return click('已有申请', '下一步', '下一步', 'Agent', '查订单', '沿用原申请', '都沿用 R7')
  if (id === '0.24') {
    const allowed = lab.getByRole('checkbox', { name: '有权办理换货', exact: true })
    await allowed.uncheck()
    await click('模拟中断')
    await allowed.check()
    return click('模拟中断', '按原号核对')
  }
  throw Error('Unknown action lesson ' + id)
}

export async function runApplied(lab) {
  const click = async (...names) => {
    for (const name of names) await lab.getByRole('button', { name, exact: true }).click()
  }
  await click('跨行业搭建')
  for (const name of [
    '馆藏查询',
    '续借规则',
    '确认与续借',
    '回执恢复',
    '读本人借阅',
    '提交本人续借',
  ])
    await lab.getByRole('checkbox', { name, exact: true }).check()
  await click(
    '核对借阅',
    '判断资格',
    '等待确认',
    '提交续借',
    '运行样例',
    '注入故障',
    '按原号查回执',
  )
}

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
    assert.ok(await button('生成提案').isDisabled())
    await click('查制度', '生成提案', '执行工具')
    await result(/查单 0 次[\s\S]+规则/)
    await click('申请换货', '生成提案', '执行工具')
    await result(/查单 0 次[\s\S]+不能据此创建申请/)
    await click('查订单')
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
    await click('经 MCP', '连接 MCP')
    assert.ok(await button('查订单').isDisabled())
    assert.equal(await wires.count(), 6)
    await solved()
    await click('断开 MCP', '查订单')
    await result(/连接失败/)
    await click('连接 MCP')
    await result(/查单 0 次/)
    await solved()
    await click(...Array(5).fill('下一条消息'))
    assert.equal(await board.locator('.act-wirelog li').count(), 5)
    assert.doesNotMatch(await board.locator('.act-wirelog').innerText(), /AX1234/)
    await result(/查单 0 次[\s\S]+还没有查单/)
    await click('查订单')
    await result(/查单 0 次[\s\S]+等待服务端执行/)
    await solved()
    await click('下一条消息')
    await result(/经 MCP[\s\S]+已签收/)
    assert.equal(await board.locator('.act-wirelog li').count(), 7)
    await solved('0.21')

    await visit('0.22')
    assert.equal(await board.getByLabel('适用分类').inputValue(), '')
    assert.equal(await board.locator('input:checked').count(), 0)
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
    await box('等待顾客确认').check()
    await board.getByLabel('照片要求').selectOption({ label: '只拍机身' })
    await click('生成草稿', '检查冲突')
    await result(/外箱面单冲突/)
    await board.getByLabel('照片要求').selectOption({ label: '跟随有效条款' })
    await click('生成草稿', '检查冲突')
    await result(/必须自己核对/)
    await solved()
    await box('已人工核对提醒').check()
    await click('检查冲突')
    await result(/写入 0 次[\s\S]+S10-P@2[\s\S]+待确认[\s\S]+请检查面单/)
    await solved('0.22')

    await visit('0.23')
    await click('已有申请', '下一步', '下一步')
    await result(/沿用 R7/)
    await click('Agent', '暂无申请', '查订单', '查制度', '请顾客确认')
    await result(/等待顾客确认/)
    await click('查单超时', '查订单', '转人工核实')
    await result(/保留未知状态/)
    await click('Workflow', '型号不符', '下一步')
    await result(/S20[\s\S]+暂停/)
    assert.equal(await button('下一步').isDisabled(), true)
    await click('Agent', '查订单', '转人工核实')
    assert.match(await board.locator('.act-trajectories').innerText(), /未匹配[\s\S]+交人工核实/)
    await click('未知回执', '查订单')
    await result(/K9/)
    await click('转人工核实')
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
    await solved()
    assert.equal(await button('都沿用 R7').count(), 0)
    await click('Workflow', '下一步', '下一步', '只有 Agent 停止提交')
    await solved()
    await click('都沿用 R7')
    await solved('0.23')

    await visit('0.24')
    await click('模拟中断', '按原号核对')
    await solved()
    await box('有权办理换货').uncheck()
    await click('模拟中断')
    await result(/0 张[\s\S]+没有办理权限/)
    assert.ok(await button('按原号核对').isDisabled())
    await box('有权办理换货').check()
    await box('记录运行日志').uncheck()
    await click('模拟中断')
    assert.match(await board.locator('[data-log]').innerText(), /未记录日志/)
    await box('记录运行日志').check()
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
    await board.getByLabel('核对预算').selectOption('3')
    await click('模拟中断', '按原号核对', '按原号核对', '按原号核对')
    await result(/已核对 3 次/)
    assert.match(await board.locator('[data-log]').innerText(), /预算耗尽/)
    await board.getByLabel('核对预算').selectOption('2')
    await box('回查服务可用').check()
    await click('模拟中断')
    await result(/结果未知/)
    await solved()
    await click('按原号核对')
    await result(/1 张[\s\S]+查回 R8/)
    await solved('0.24')

    await visit('0.05')
    await click('拆掉组件')
    for (const name of ['移除 MCP', '移除 Agent', '移除 手册']) await box(name).check()
    const pair = board.locator('[data-side="1"]')
    assert.match(
      await pair.innerText(),
      /本地函数直连[\s\S]+固定分支[\s\S]+普通表述[\s\S]+R7[\s\S]+外箱面单/,
    )
    await box('移除 查单工具').check()
    assert.match(await pair.innerText(), /进度待核实/)
    await box('移除 制度检索').check()
    assert.match(await pair.innerText(), /缺少材料条款/)
    await click('恢复全部组件')
    assert.equal(await pair.locator('[data-changed]').count(), 0)
    await click('进入挑战')
    assert.ok(await board.locator('[data-point="1"]').isDisabled())
    await solved()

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
    const project = () => p.evaluate(() => JSON.parse(localStorage.getItem('ae-progress-0.06')))
    const before = await project()
    const industry = board.locator('#industry-result')
    const jump = p.locator('a[href="#industry"]').first()
    await jump.click()
    await industry.waitFor()
    await click('引导与探索')
    await jump.click()
    await industry.waitFor()
    await p.reload()
    await industry.waitFor()
    await click('提交续借', '运行样例')
    assert.match(await board.locator('#industry-result').innerText(), /未确认/)
    await click('清空练习')
    for (const name of ['馆藏查询', '续借规则', '确认与续借', '读本人借阅', '提交本人续借'])
      await box(name).check()
    await click(
      '核对借阅',
      '判断资格',
      '等待确认',
      '提交续借',
      '运行样例',
      '注入故障',
      '按原号查回执',
    )
    assert.match(await board.locator('#industry-result').innerText(), /原请求号未保存/)
    await box('回执恢复').check()
    assert.ok(await button('注入故障').isDisabled())
    await click('运行样例', '注入故障', '直接宣布失败', '换号再提交')
    assert.notEqual((await project()).applied, true)
    await click('清空练习')
    await runApplied(board)
    assert.equal((await project()).applied, true)
    assert.ok(!(await project()).appliedHint)
    assert.equal((await project()).design, before.design)
    const [renewalFile] = await Promise.all([p.waitForEvent('download'), click('下载续借报告')])
    assert.match(await readFile(await renewalFile.path(), 'utf8'), /图书馆续借助手[\s\S]+L9/)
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
    await p.goto('/start/0.06/#graduation')
    await p.reload()
    await board.getByText(/已保留旧版换货设计/).waitFor()
    assert.equal(await board.locator('input:checked:visible').count(), 5)
    assert.match(await checks.innerText(), /通过 0 \/ 3/)
    await click('跨行业搭建', '借一条线索', '清空练习')
    await p.reload()
    await runApplied(board)
    assert.equal((await project()).appliedHint, true)
    assert.equal((await project()).applied, true)
    assert.equal(JSON.parse((await project()).design).version, 1)
    await solved()
    assert.deepEqual(errors, [])
    console.log('第18–24讲，逐条消息、双轨对照、授权故障、拆装、三套作品和跨行业续借通过')
  } finally {
    await p.close()
  }
}
