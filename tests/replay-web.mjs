import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

export async function replayChecks(browser, baseURL) {
  const read = (file) =>
    JSON.parse(readFileSync(new URL('../src/data/' + file, import.meta.url), 'utf8'))
  const lessons = read('catalog.json').filter((r) => r.kind !== '网页')
  const records = read('replays.json')
  assert.deepEqual(Object.keys(records).sort(), lessons.map((r) => r.id).sort())
  for (const { id } of lessons) {
    const { source, ask, why, samples } = records[id]
    assert.ok(/历史实测|教学模拟|离线预览/.test(source) && ask && why, id)
    assert.ok(samples.length >= 2, id)
    assert.equal(new Set(samples.map((s) => s.label)).size, samples.length, id)
    for (const { label, result } of samples)
      assert.ok(label && result && !/undefined|NaN/.test(result), id)
  }
  const pairs = records['1.13'].samples
  assert.equal(pairs.length, 30)
  for (const which of ['result', 'other']) {
    const correct = pairs.filter((r) => r[which].includes('\n命中 · ')).length
    assert.equal(correct, which === 'result' ? 17 : 16)
  }
  const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(15000)
  const $ = (q) => page.locator(q)
  const go = async (path) =>
    assert.ok((await page.goto(path, { waitUntil: 'domcontentloaded' })).ok())
  const fit = async () =>
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  const reveal = () => $('#replay .rp-next').click()
  const body = () => $('#rp-results').innerText()
  try {
    await go('/learn/1.13/#replay')
    await $('#replay select:enabled').waitFor()
    assert.equal(await $('#replay select option').count(), 30)
    assert.equal(await $('#replay select').inputValue(), '4')
    assert.ok(await $('#rp-results').isHidden())
    await reveal()
    assert.match(await body(), /B05[\s\S]*换货[\s\S]*理解错误[\s\S]*待确认[\s\S]*命中/)
    await fit()
    await $('#replay select').selectOption('6')
    assert.ok(await $('#rp-results').isHidden())
    await reveal()
    assert.match(await body(), /B07[\s\S]*缺少必要事实[\s\S]*格式错误/)
    await $('#replay .rp-reset').click()
    assert.ok(await $('#rp-results').isHidden())
    assert.equal(await $('#replay select').inputValue(), '4')
    await $('#replay [aria-controls=rp-local]').click()
    assert.match(await $('#rp-local').innerText(), /Qwen 0.5B[\s\S]*Qwen 1.5B[\s\S]*pnpm lab 1.13/)
    assert.ok(await $('#rp-online').isHidden())
    await fit()
    const state = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('ae-progress-1.13') || '{}'),
    )
    assert.ok(!state.reproduced && !state.labs?.length)
    await go('/prepare/#first-run')
    await $('#first-run').waitFor()
    for (const os of ['Windows', 'macOS', 'Linux'])
      await page.locator('summary').filter({ hasText: os }).first().click()
    await $('#launch summary').click()
    assert.match(await $('#launch').innerText(), /18080[\s\S]*18081[\s\S]*18082[\s\S]*18083/)
    assert.equal(await page.locator('article a[href$="#replay"]').count(), lessons.length)
    await fit()
    await page.setViewportSize({ width: 1440, height: 960 })
    await go('/learn/2.13/#replay')
    await reveal()
    assert.match(await body(), /timeout/)
    await $('#replay select').selectOption('1')
    await reveal()
    assert.match(await body(), /timeout[\s\S]*disconnected/)
    await $('#replay select').selectOption('3')
    await reveal()
    assert.match(await body(), /disconnected[\s\S]*complete/)
    assert.doesNotMatch(await body(), /timeout/)
    await $('#replay .rp-again').click()
    assert.ok(await $('#rp-results').isHidden())
    await go('/learn/8.15/#replay')
    assert.match(await $('#rp-online').innerText(), /云端未验证/)
    await go('/learn/9.41/#replay')
    await $('#replay [aria-controls=rp-local]').click()
    assert.match(await $('#rp-local').innerText(), /默认仅预览/)
    await fit()
    console.log(
      '本机实验回放 · ' + lessons.length + ' 份数据、双模型 30 题、准备页、实测与预览边界通过',
    )
  } finally {
    await page.close()
  }
}
