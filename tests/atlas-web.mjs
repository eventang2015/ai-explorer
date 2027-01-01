import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { sequence } from '../src/lib/clinic.ts'
import { independent } from '../src/data/independent.ts'

export async function atlasChecks(browser, baseURL, out) {
  mkdirSync(out, { recursive: true })
  // A lesson can be interactive while a later module is still in flight.
  for (const [module, path] of [
    ['BuildIndex', '/start/0.04/#task'],
    ['_id_', '/start/0.07/#transfer'],
  ]) {
    const cold = await browser.newPage({ baseURL })
    const hold = Promise.withResolvers()
    const pattern = '**/_astro/' + module + '.*.js'
    try {
      await cold.addInitScript(() =>
        localStorage.setItem(
          'ae-progress-0.07',
          JSON.stringify({ operated: true, quiz: true, transfer: false }),
        ),
      )
      await cold.route(pattern, async (route) => {
        await hold.promise
        await route.continue()
      })
      const boot = cold.waitForRequest(pattern, { timeout: 15000 })
      await cold.goto(path, { waitUntil: 'commit' })
      await boot
      if (module === 'BuildIndex') {
        const lab = cold.locator('#build-index')
        await lab.locator('summary').click()
        const build = lab.getByRole('button', { name: '建立索引' })
        assert.ok(await build.isDisabled())
        assert.ok(await lab.locator('[data-split]').first().isDisabled())
        hold.resolve()
        await build.click()
        await lab.getByRole('button', { name: '破损要拍什么？' }).click()
        assert.match(await lab.locator('[role=status]').innerText(), /不完整/)
      } else {
        await cold.locator('[data-progress][aria-busy=true]').waitFor()
        const right = cold.locator('#transfer button[data-ok="1"]')
        assert.ok(await right.isDisabled())
        hold.resolve()
        await right.click()
        assert.equal(await cold.locator('[data-part][data-passed]').count(), 3)
      }
    } finally {
      hold.resolve()
      await cold.close()
    }
  }
  console.log('慢网下先读取三项进度再答题、切分实验首次建库通过')
  const p = await browser.newPage({
    baseURL,
    viewport: { width: 320, height: 780 },
    reducedMotion: 'reduce',
    hasTouch: true,
  })
  const $ = (s) => p.locator(s),
    go = async (path) => assert.ok((await p.goto(path)).ok(), path)
  const tap = (root, name) => root.getByRole('button', { name, exact: true }).click()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(16000)
  const fits = async () =>
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      p.url(),
    )
  try {
    for (const id of ['0.07', '0.14']) {
      await go('/start/' + id + '/#solo')
      const root = $('#solo')
      await root.locator('fieldset:enabled').waitFor()
      const help = id === '0.07'
      if (help) await tap(root, '我不确定')
      else {
        await root.locator('[data-item="1"]').click()
        await tap(root, '核对答案')
        assert.match(await root.innerText(), /再试一次/)
      }
      await tap(root, '重新尝试')
      await p.reload()
      await root.locator('fieldset:enabled').waitFor()
      assert.match(await root.locator('[data-history]').innerText(), help ? /已借提示/ : /未通过/)
      for (const n of independent[id].answer) await root.locator('[data-item="' + n + '"]').click()
      await tap(root, '核对答案')
      assert.match(
        await root.locator('[data-history]').innerText(),
        help ? /已借提示通过/ : /重试通过/,
      )
    }
    await go('/start/map/?lesson=0.04')
    await $('fieldset.atlas:enabled').waitFor()
    assert.equal(await $('[data-concept]').count(), 24)
    assert.equal(await $('[data-concept][aria-pressed=true]').getAttribute('data-concept'), '17')
    await fits()
    const links = $('[data-edge]')
    assert.equal(await links.count(), 2)
    const before = await $('[data-relation]').innerText()
    const dest = await links.last().getAttribute('data-edge')
    await links.last().click()
    assert.notEqual(before, await $('[data-relation]').innerText())
    await $('[data-relation] button').click()
    assert.equal(await $('[data-concept][aria-pressed=true]').getAttribute('data-concept'), dest)
    const reply = $('[data-flow-reply]')
    const check = async (label) => p.getByRole('checkbox', { name: label, exact: true }).click()
    await check('通过 MCP')
    assert.match(await $('.atlas .trace-box').last().innerText(), /经 MCP/)
    assert.match(await reply.innerText(), /已签收/)
    await check('顾客授权')
    assert.match(await reply.innerText(), /未核实物流/)
    await check('查有效制度')
    assert.match(await reply.innerText(), /缺少制度/)
    await check('模型组织文字')
    assert.doesNotMatch(await reply.innerText(), /小林/)
    await fits()
    await p.setViewportSize({ width: 1280, height: 920 })
    await $('[data-concept="17"]').click()
    await p.screenshot({ path: out + '/map.png', fullPage: true })
    await p.setViewportSize({ width: 320, height: 780 })
    await go('/start/clinic/')
    await $('.clinic:enabled').waitFor()
    const replay = () => tap($('.clinic'), '应用并重放')
    for (const [group, cases] of sequence.entries()) {
      await $('.clinic .atlas-tabs button').nth(group).click()
      for (const [v, fault] of cases.entries()) {
        await $('[data-case="' + v + '"]').click()
        await $('[data-why-stage]').selectOption(String(fault))
        await $('[data-fix]').selectOption(String((fault + 1) % 5))
        await replay()
        assert.match(await $('[data-repaired=false]').innerText(), /先打开/)
        if (fault > 0) await $('[data-stage="' + (fault - 1) + '"]').click()
        await $('[data-stage="' + fault + '"]').click()
        await replay()
        assert.match(await $('[data-repaired=false]').innerText(), /没解决/)
        await $('[data-fix]').selectOption(String(fault))
        await replay()
        assert.match(await $('[data-repaired=true]').innerText(), /重放结果/)
        await fits()
      }
    }
    await p.reload()
    await $('.clinic:enabled').waitFor()
    assert.match(await $('.case-strip').innerText(), /15 \/ 15/)
    await p.screenshot({ path: out + '/clinic.png', fullPage: true })
    await go('/me/#map')
    await $('#backup:enabled').waitFor()
    assert.match(await $('#depth').innerText(), /故障诊断 15 \/ 15/)
    assert.equal(await $('#suggested a[href$="#applied"]').count(), 2)
    const download = p.waitForEvent('download')
    await $('#backup').click()
    const file = await (await download).path()
    await p.evaluate(() => localStorage.clear())
    await p.reload()
    await $('#restore:enabled').waitFor()
    p.once('dialog', (d) => d.accept())
    await $('#restore').setInputFiles(file)
    await $('#depth').filter({ hasText: '故障诊断 15 / 15' }).waitFor()
    assert.match(await $('#depth').innerText(), /重试通过 1 讲/)
    assert.match(await $('#depth').innerText(), /借提示 1 讲/)
    await fits()
    await go('/start/0.11/#task')
    await $('#experiment [data-reset]:enabled').waitFor()
    await $('summary').filter({ hasText: '换成语音' }).click()
    const sample = $('details')
      .filter({ has: $('audio') })
      .last()
    for (const [i, label] of ['第一条', '第二条', '第三条'].entries()) {
      await tap(sample, label)
      const duration = await $('audio').evaluate(async (el) => {
        el.muted = true
        await el.play()
        el.pause()
        return el.duration
      })
      assert.ok(duration > 0, String(i))
    }
    await tap(sample, '对照原句和转写')
    assert.match(await sample.innerText(), /不想管/)
    await fits()
    await go('/start/0.19/#task')
    await $('#experiment [data-reset]:enabled').waitFor()
    await $('summary').filter({ hasText: '用真实向量' }).click()
    const proof = $('.record[open] .proof [data-live-detail]').last()
    assert.match(await proof.innerText(), /什么时候能换货/)
    await tap($('#experiment'), '退款的钱几天能到账？')
    assert.match(await proof.innerText(), /退款到账时间/)
    await fits()
    await go('/start/0.04/#task')
    const lab = $('#build-index')
    await $('#evidence fieldset:enabled').waitFor()
    await lab.locator('summary').click()
    for (const cut of [1, 2]) {
      await lab.locator('[data-split="' + cut + '"]').click()
      await tap(lab, '建立索引')
      await tap(lab, '破损要拍什么？')
      if (cut === 1) {
        assert.match(await lab.locator('[role=status]').innerText(), /不完整/)
        await tap(lab, '保留这版答复')
        await lab.locator('input').check()
      }
      assert.match(await lab.locator('[role=status]').innerText(), /外箱面单/)
      await fits()
    }
    assert.equal(await $('#task[data-done]').count(), 0)
    assert.deepEqual(errors, [])
    console.log('知识图、数据流、15 例诊断、重试与提示备份、3 条语音、实测向量和切分索引通过')
  } finally {
    await p.close()
  }
}
