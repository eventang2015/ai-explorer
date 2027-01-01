import assert from 'node:assert/strict'
export async function learningChecks(browser, baseURL) {
  const p = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } })
  p.setDefaultTimeout(15000)
  const $ = (s) => p.locator(s)
  const go = async (url) => assert.ok((await p.goto(url, { waitUntil: 'domcontentloaded' })).ok())
  const state = (id) =>
    p.evaluate((id) => JSON.parse(localStorage.getItem('ae-progress-' + id) || '{}'), id)
  const block = Promise.withResolvers()
  await p.route('**/_astro/reader.*.js', async (r) => {
    await block.promise
    await r.continue()
  })
  try {
    await go('/learn/3.01/#notes')
    assert.ok(await $('#notes textarea').isDisabled())
    assert.doesNotMatch(await $('article').innerText(), /\[\[LAB|答案\s*[ABC]。/)
    await p.evaluate(() =>
      localStorage.setItem('ae-progress-3.01', JSON.stringify({ note: '已保存的笔记' })),
    )
  } finally {
    block.resolve()
  }
  await $('.quiz').waitFor()
  assert.equal(await $('#notes textarea').inputValue(), '已保存的笔记')
  await $('#notes textarea').fill('慢网后的编辑')
  assert.match(await $('#save-message').innerText(), /已在/)
  await p.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error('quota')
    }
  })
  await $('#notes textarea').fill('保存失败的草稿')
  assert.match(await $('#save-message').innerText(), /未保存/)
  assert.equal((await state('3.01')).note, '慢网后的编辑')
  await go('/learn/3.04/')
  const lab = $('.experiment')
  await lab.getByText('同意短信').click()
  await lab.locator('input').check()
  assert.equal(await lab.locator('button:enabled').count(), 0)
  assert.equal(await lab.locator('[aria-pressed=true]').count(), 0)
  await lab.locator('input').uncheck()
  assert.match(await lab.innerText(), /版本 1\s+短信/)
  await lab.getByText('改为邮件').click()
  await lab.getByText('撤回同意').click()
  assert.match(await lab.innerText(), /作用域或版本不符/)
  await p.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw Error('denied')
        },
      },
    }),
  )
  await go('/learn/2.13/')
  await lab.getByText('复制命令').click()
  await lab.getByText('请选中上方命令复制').waitFor()
  assert.equal((await state('2.13')).labs, undefined)
  assert.ok(!(await state('2.13')).reproduced)
  await lab.getByText('我已在本地复现').click()
  assert.equal((await state('2.13')).reproduced, true)
  await go('/me/')
  await $('[data-item="2.13"]')
    .getByText(/本机已复现/)
    .waitFor()
  await go('/learn/2.13/')
  await lab.getByText('已自报复现 · 撤销').click()
  assert.equal((await state('2.13')).reproduced, false)
  console.log('笔记慢网和保存失败、记忆只读、复制被拒、自报复现及撤销通过')
  await go('/courses/?search')
  for (const [ask, id, word] of [
    ['什么是 RAG？', '5.01', 'rag'],
    ['RAG 是什么', '5.01', 'rag'],
    ['智能体', '6.02', 'agent'],
    ['短期记忆', '3.08', 'short-memory'],
    ['长期记忆', '3.10', 'long-memory'],
  ]) {
    await $('#filter').fill(ask)
    assert.equal(
      await $('.more-results a:visible').first().getAttribute('href'),
      '/concepts/' + word + '/',
    )
    await $('.course-row:visible a[href="/learn/' + id + '/"]').waitFor()
  }
  await $('.menu-btn').click()
  await $('#main-menu.open a:focus').waitFor()
  await p.keyboard.press('Escape')
  assert.ok(await $('#main-menu').isHidden())
  assert.ok(await $('.menu-btn:focus').count())
  await go('/start/0.03/')
  await $('.g-check [data-ok="1"]').click()
  await $('.g-check [role=status]')
    .getByText(/判断正确/)
    .waitFor()
  await $('a[href="/learn/3.10/"]').click()
  await $('.predict').waitFor()
  await go('/learn/2.13/')
  for (const n of ['2.06', '2.07'])
    await $('.prereqs a[href="/learn/' + n + '/"]')
      .first()
      .waitFor()
  await $('.predict label').first().click()
  await $('.predict button').click()
  if ((await state('2.13')).predict) {
    await $('.predict label').last().click()
    await $('.predict button').click()
  }
  assert.equal((await state('2.13')).predict, false)
  await go('/me/')
  await $('#last-guide')
    .getByText(/上次导读/)
    .waitFor()
  assert.equal(await $('#last-guide').evaluate((a) => a.pathname), '/start/0.03/')
  assert.match(await $('#guide-count').innerText(), /1 \/ 12/)
  assert.match(await $('#progress').innerText(), /0 \/ 170/)
  await $('#review a[href="/learn/2.13/#predict"]').click()
  await $('.predict').waitFor()
  await $('.predict label').first().click()
  await $('.predict button').click()
  if (!(await state('2.13')).predict) {
    await $('.predict label').last().click()
    await $('.predict button').click()
  }
  await go('/me/')
  assert.equal(await $('#review a').count(), 0)
  const [file] = await Promise.all([p.waitForEvent('download'), $('#backup').click()])
  const restore = async (data) => {
    p.once('dialog', (d) => d.accept())
    await $('#restore').setInputFiles(data)
    await p.getByText('导入完成。', { exact: true }).waitFor()
  }
  await p.evaluate(() => localStorage.clear())
  await go('/me/')
  await restore(await file.path())
  assert.equal((await state('0.03')).quiz, true)
  assert.equal((await state('2.13')).predict, true)
  await go('/me/')
  const old = {
    version: 1,
    items: { '3.10': { note: '旧版', star: true, quiz: true, done: true, labs: ['3.10'] } },
  }
  await restore({
    name: 'old.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(old)),
  })
  const row = $('[data-item="3.10"]')
  assert.match(await row.innerText(), /旧版操作记录/)
  assert.doesNotMatch(await row.innerText(), /本机已复现/)
  const { visited, ...legacy } = await state('3.10')
  assert.ok(visited > 0)
  assert.deepEqual(legacy, { scroll: 0, ...old.items['3.10'] })
  console.log('搜索问法、直接先修、键盘收起、导读独立计分、错题重答与两代备份通过')
  await p.close()
}

export async function workshopChecks(browser, baseURL, out) {
  const { mkdirSync } = await import('node:fs')
  mkdirSync(out, { recursive: true })
  const slow = await browser.newPage({ baseURL })
  const block = Promise.withResolvers()
  await slow.route('**/_astro/Workshop.*.js', async (route) => {
    await block.promise
    await route.continue()
  })
  try {
    const pending = slow.waitForRequest('**/_astro/Workshop.*.js')
    await slow.goto('/experiments/graph/', { waitUntil: 'commit' })
    await pending
    const second = slow.getByRole('button', { name: '第二跳 · 找同批单' })
    await second.waitFor()
    assert.ok(await second.isDisabled(), '脚本到达前不可点实验控件')
    block.resolve()
    await second.click()
    assert.match(await slow.locator('.lab-readout').innerText(), /AX2、AX3/)
    console.log('慢网实验加载前禁用，就绪后第一击生效')
  } finally {
    block.resolve()
    await slow.close()
  }
  for (const width of [390, 1440]) {
    const p = await browser.newPage({ baseURL, viewport: { width, height: 900 } })
    p.setDefaultTimeout(15000)
    const errors = []
    p.on('pageerror', (err) => errors.push(err.message))
    const go = async (path) => assert.ok((await p.goto(path)).ok(), path)
    const $ = (s) => p.locator(s)
    const fit = async () =>
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        p.url(),
      )
    const tap = async (...labels) => {
      for (const name of labels)
        await $('.bench').getByRole('button', { name, exact: true }).click()
    }
    const has = async (re) => assert.match(await $('.lab-readout').innerText(), re)
    const snap = async (id) =>
      p.screenshot({ path: out + '/' + id + '-' + width + '.png', fullPage: true })
    await go('/')
    await fit()
    await snap('home')
    await go('/prepare/#p6.14')
    await fit()
    assert.match(await $('[id="p6.14"] pre').innerText(), /4.09\s+pnpm lab 4.10\s+pnpm lab 6.14/)
    await go('/map/?part=knn#wiring')
    assert.match(await $('[data-from=knn]').innerText(), /全量精确扫描/)
    await go('/concepts/graphrag/')
    await $('.explore a[href="/experiments/graph/"]').click()
    const bench = $('.bench')
    for (const id of [
      'graph',
      'skills',
      'harness',
      'neighbors',
      'mcp',
      'agent',
      'prompt',
      'diagnose',
    ]) {
      if (id !== 'graph') await go('/experiments/' + id + '/')
      await $('.bench:enabled').waitFor()
      const before = await bench.innerText()
      switch (id) {
        case 'graph':
          await tap('第二跳 · 找同批单')
          await has(/AX2、AX3/)
          await bench.locator('input').uncheck()
          await has(/候选通过/)
          assert.doesNotMatch(await $('.lab-readout').innerText(), /AX3/)
          break
        case 'skills':
          await tap('查退款进度')
          assert.match(await bench.innerText(), /未载入正文/)
          await tap('不换货，想退款')
          await has(/误匹配/)
          await tap('到货破损，想换货')
          for (const check of await bench.locator('input').all()) await check.check()
          await has(/交给后端复核/)
          break
        case 'harness':
          await tap('执行下一步', '中断并恢复', '切换模型', '执行下一步')
          await has(/等待本人确认/)
          await tap('重置实验')
          await bench.locator('input').uncheck()
          await tap('执行下一步', '中断并恢复', '切换模型', '执行下一步')
          await has(/预算已耗尽/)
          break
        case 'neighbors':
          await has(/漏检/)
          await tap('ef = 2')
          await has(/命中/)
          break
        case 'mcp':
          await tap('列出工具', '请求查单')
          await bench.locator('input').uncheck()
          await tap('请求查单')
          await has(/已签收[\s\S]+服务拒绝/)
          break
        case 'agent':
          await tap('查询超时，结果未知', '请顾客确认后申请')
          await has(/不能推断没受理/)
          break
        case 'prompt':
          await tap('退款制度', '只依据材料，注明无法确认的部分')
          await has(/只能确认退款渠道/)
          await tap('该单进度')
          await has(/预计周五到账/)
          break
        case 'diagnose':
          await tap('查输出格式')
          assert.match(await bench.innerText(), /东仓\|1/)
          await tap('合法但错误的编号')
          assert.match(await bench.innerText(), /来源错误/)
          await tap('填入参考结果')
          assert.match(await bench.innerText(), /本题通过/)
          await tap('自动分流 · 60/100')
          await bench.locator('select').selectOption('19')
          await tap('查候选材料')
          assert.match(await bench.innerText(), /中厅\|1/)
          break
      }
      await fit()
      await snap(id)
      await tap('重置实验')
      assert.equal(await bench.innerText(), before)
    }
    assert.deepEqual(errors, [])
    console.log(width, '准备页、图谱与八个独立实验正反路径及重置通过')
    await p.close()
  }
}
