import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { cases } from '../src/data/unknown.ts'
export const attempts = {
  0.07: [['停用'], '月卡', ['停用月卡']],
  0.13: [
    ['专家辨听的物种名', '让语言模型按物种名起草'],
    '1',
    ['分类器给出的物种名', '让语言模型按物种名起草'],
  ],
  0.14: [['3', '1'], '2', ['4', '1']],
  0.08: [['2', '单独分到普通洗'], '4', ['1', '另请店员确认']],
  0.15: [['81 24 6'], '3', ['81 81'], ['24 6 81']],
  0.09: [['4'], '6', ['5']],
  0.02: [['90'], '4', ['86'], ['94']],
  '0.10': [['6 4'], '1', ['4 1 2'], ['1 5 2 4']],
  0.01: [['前台登记簿', 'D8', '照原文展示'], '306', ['前台登记簿', 'D8', '按原文润色']],
  0.16: [['08', 'B'], '1', ['8', 'b']],
  0.11: [['附带原图', '读图与文字', '无'], '展厅', ['手工补录', '读文字', '6 1908']],
  0.12: [['本机分类', '只记录次数'], '0', ['云端用品名和金额', '不发日志']],
  0.17: [['仅依据原文', '尚未确认'], '周四', ['只用本次记录', '待定']],
  0.18: [['双项摘要 20 片', '保留', '9'], '0', ['原文 27 片', '移除', '8']],
  0.03: [['当前账号', '移除小安记录'], '0'],
  0.19: [['4', '1'], '1', ['5', '2']],
  0.04: [['CB', '仅看线上展'], 'A', ['D', '仅看线上展']],
  '0.20': [['available', '楼号', '2'], '2'],
  0.21: [['tools/call', '13'], '9', ['tools/call', '12']],
  0.22: [['签到', '排版', '只起草'], '8', ['签到', '标题', '只起草']],
  0.23: [['告诉当事人缺附件', '结束'], '2', ['转告值班老师缺附件', '结束']],
  0.24: [['C31', '核对原请求'], 'T9', ['C31', '重放原请求']],
  0.05: [['M1 P3', '只回复'], '3', ['M1 P3', '刷新记录后回复']],
}

export async function unknownChecks(browser, baseURL, out) {
  mkdirSync(out, { recursive: true })
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 320, height: 900 },
    acceptDownloads: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.setDefaultTimeout(15000)
  const root = page.locator('#unknown')
  const find = (name) => root.locator('[data-' + name + ']')
  const progress = (id) =>
    page.evaluate((id) => JSON.parse(localStorage.getItem('ae-progress-' + id) || '{}'), id)
  const go = async (id) => {
    assert.ok((await page.goto('/start/' + id + '/#unknown')).ok(), id)
    await page.locator('#unknown[open][data-ready="true"] fieldset:enabled').waitFor()
  }
  try {
    for (const [id, [values, answer]] of Object.entries(attempts)) {
      await go(id)
      assert.equal(await find('lock').isDisabled(), true, id)
      assert.equal(await find('run').count(), 0, id)
      await find('guess').fill(id === '0.07' ? '人工' : cases[id].expected)
      await find('lock').click()
      await find('run').click()
      assert.equal(await find('proof').count(), 0, id)
      assert.ok((await find('trace').innerText()).trim(), id)
      assert.equal((await progress(id)).unknown, false, id)
      if (id === '0.07') await find('clue').click()
      for (const [i, v] of values.entries()) {
        const field = root.locator('[data-u="' + i + '"]')
        if (cases[id].fields[i].options) await field.selectOption(v)
        else await field.fill(v)
      }
      await find('run').click()
      await find('proof').fill('错误证据')
      await find('verify').click()
      assert.equal((await progress(id)).unknown, false, id)
      await find('proof').fill(answer)
      await find('verify').click()
      assert.equal(await find('verified').getAttribute('data-verified'), 'true', id)
      const row = await progress(id)
      assert.equal(row.unknown, true, id)
      assert.equal(row.unknownTries, 3, id)
      assert.equal(!!row.unknownHint, id === '0.07', id)
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        id,
      )
      if (id === '0.07') {
        await find('restart').click()
        await page.reload()
        // The server-rendered form is already visible while progress is still loading.
        await page.locator('#unknown[open][data-ready="true"] fieldset:enabled').waitFor()
        assert.ok(await find('lock').isDisabled())
        assert.match(await find('unknown-summary').innerText(), /借助提示完成/)
      }
    }
    await page.setViewportSize({ width: 390, height: 920 })
    await go('0.06')
    assert.equal(await find('present').isDisabled(), true)
    assert.equal(await find('repair').count(), 0)
    await find('proposal').fill('让共享画室的店主通过本地排班表查空位，再由预约服务锁定一个时段。')
    await find('risk').fill('预约回执漏发，用户会误以为没约上。')
    await find('present').click()
    assert.equal(await find('review').isDisabled(), true)
    await find('repair').fill('暂停重提，按原预约号回查。')
    await find('cite').fill('同一请求重放两遍，排班表仅登记一次。')
    await find('rate').selectOption('2')
    await find('reason').fill('尚未实测并发预约，下一步请同伴验证。')
    await find('review').click()
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      find('project-download').click(),
    ])
    const md = readFileSync(await dl.path(), 'utf8')
    for (const part of [
      '共享画室',
      '预约回执漏发',
      '临时情况',
      '暂停重提',
      '排班表仅登记一次',
      '可以演示',
      '尚未实测并发预约',
    ])
      assert.ok(md.includes(part), part)
    const data = await progress('0.06')
    assert.equal(data.unknown, true)
    assert.ok(!JSON.stringify(data).includes('共享画室'))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}
