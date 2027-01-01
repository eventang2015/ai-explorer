import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { applied } from '../src/data/applied.ts'

export const scenarios = {
  0.07: ['请别寄，我要自取'],
  0.13: ['1', '2', '1'],
  0.14: ['1', '1', '1'],
  0.08: ['0.4', '0.2', '2'],
  0.15: ['1', '12', '12'],
  0.09: ['2', '8', '2'],
  0.02: ['0.5', '169'],
  '0.10': ['1', '1', '2'],
  0.01: ['0', '1', '1', '1'],
  0.16: ['1', 'P28', '140'],
  0.11: ['1', '不要取消', '1'],
  0.12: ['1', '2', '0'],
  0.17: ['1', '1', '1', '1', '0', '0'],
  0.18: ['1', '0', '11'],
  0.03: ['1', '0', '1'],
  0.19: ['1.5', '1', '2'],
  0.04: ['2', '2', '2026-8'],
  '0.20': ['1', '1', '1'],
  0.21: ['3', '3'],
  0.22: ['1', '1', '1', '0'],
  0.23: ['1', '2', '1'],
  0.24: ['1', '1', '1'],
  0.05: ['1', '1', '1', '0', '0', '0'],
}

export async function appliedChecks(browser, baseURL, out) {
  mkdirSync(out, { recursive: true })
  const page = await browser.newPage({ baseURL, viewport: { width: 320, height: 780 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.setDefaultTimeout(12000)
  const lab = page.locator('#applied')
  const button = (name) => lab.getByRole('button', { name, exact: true })
  const progress = (id) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem('ae-progress-' + k) || '{}'), id)
  try {
    for (const [id, values] of Object.entries(scenarios)) {
      assert.ok((await page.goto('/start/' + id + '/#applied')).ok(), id)
      await page.locator('#applied[open][data-ready="true"]').waitFor()
      await button('核验这次操作').click()
      assert.match(await lab.getByRole('status').innerText(), /再试一次/, id)
      assert.ok(!(await progress(id)).applied, id)
      if (id === '0.07') {
        await button('借一条线索').click()
        await button('重设条件').click()
        assert.equal((await progress(id)).appliedHint, true)
      }
      for (const [i, value] of values.entries()) {
        const field = lab.locator('[data-field="' + i + '"]')
        const f = applied[id].fields[i]
        if (f.kind === 'choice') await field.selectOption(value)
        else if (f.kind === 'switch') await field.setChecked(value === '1')
        else if (f.kind === 'range') {
          await field.press('Home')
          for (let j = 0; j < Math.round((Number(value) - f.min) / f.step); j++)
            await field.press('ArrowRight')
        } else await field.fill(value)
      }
      await button('核验这次操作').click()
      assert.match(await lab.getByRole('status').innerText(), /^通过/, id)
      const record = await progress(id)
      assert.equal(record.applied, true, id)
      assert.equal(!!record.appliedHint, id === '0.07', id)
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        id,
      )
      if (id === '0.07') {
        assert.ok(!JSON.stringify(record).includes(values[0]))
        await page.reload()
        await lab.locator('fieldset:enabled').waitFor()
        assert.match(await lab.locator('[data-applied-history]').innerText(), /已借提示完成/)
      }
      if (id === '0.18') await lab.screenshot({ path: out + '/applied-budget.png' })
    }
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}
