import { primer } from '../src/data/primer.ts'
import { challenges } from '../src/data/challenges.ts'
import { runAction } from './actions-web.mjs'
import { examples, runMini, finishMini } from './extra-primer.mjs'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

const actions = {
  0.03: ['告诉助手单号', '同意保存邮件', '会话 B', '+本轮读取长期偏好', '+本轮读取长期偏好'],
  0.04: ['换个说法', '+只查生效条款', '+补搜「破损」'],
  0.06: [
    '毕业搭建',
    '+LLM 组织回答',
    '+RAG 查制度',
    '检查当前方案',
    '授权查单',
    '+工具 查单与提交',
    '+允许查单',
    '检查当前方案',
    '办理换货',
    '+LLM 组织回答',
    '+RAG 查制度',
    '+工具 查单与提交',
    '+工作流 核对确认',
    '+运行保障 超时恢复',
    '+允许查单',
    '+允许提交',
    '检查当前方案',
  ],
}
export async function journeyChecks(browser, baseURL, out) {
  mkdirSync(out, { recursive: true })
  const p = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    colorScheme: 'dark',
  })
  p.setDefaultTimeout(15000)
  const cold = await browser.newPage({ baseURL })
  const hold = Promise.withResolvers()
  try {
    await cold.addInitScript(() =>
      localStorage.setItem(
        'ae-progress-0.07',
        JSON.stringify({ operated: true, quiz: true, transfer: true }),
      ),
    )
    await cold.route('**/_astro/me.*.js', async (route) => {
      await hold.promise
      await route.continue()
    })
    const boot = cold.waitForRequest('**/_astro/me.*.js', { timeout: 15000 })
    await cold.goto('/me/#map', { waitUntil: 'commit' })
    await boot
    await cold.locator('#map[aria-busy=true]').waitFor()
    assert.ok(await cold.locator('#backup').isDisabled())
    assert.ok(await cold.locator('#restore').isDisabled())
    hold.resolve()
    await cold.locator('#map[aria-busy=false]').waitFor()
    assert.equal(await cold.locator('[data-result="完成"]').count(), 3)
    assert.ok(await cold.locator('#backup').isEnabled())
    assert.ok(await cold.locator('#restore').isEnabled())
    console.log('慢网下标记进度读取中，绑定导入导出后显示真实进度')
  } finally {
    hold.resolve()
    await cold.close()
  }
  const errors = []
  p.on('pageerror', (e) => errors.push(p.url() + ' ' + e.message))
  const $ = (s) => p.locator(s)
  const lab = $('#task')
  const click = async (name) => {
    const box = name.startsWith('+')
    await lab
      .getByRole(box ? 'checkbox' : 'button', { name: box ? name.slice(1) : name, exact: true })
      .click()
  }
  const go = async (path) => assert.equal((await p.goto(path)).status(), 200, path)
  const shot = async (name) =>
    p.screenshot({ path: out + '/' + name + '.png', animations: 'disabled' })
  const fits = async () =>
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      p.url(),
    )
  try {
    await go('/start/')
    await p.evaluate(() => localStorage.setItem('ae-theme', 'dark'))
    await p.getByText('直接组装助手', { exact: true }).click()
    await $('#assembly .assembly:enabled').waitFor()
    await go('/')
    await $('#start[href="/start/0.07/"]').waitFor()
    await go('/start/')
    assert.match(await $('[data-last-view]').innerText(), /24 讲/)
    assert.match(await $('[data-primer-progress]').innerText(), /三项完成 0 \/ 24/)
    await $('[data-primer-start]').click()
    for (const [i, q] of primer.entries()) {
      await p.waitForURL('**' + q.href)
      await $('#check[data-track="' + q.id + '"] button:enabled')
        .first()
        .waitFor()
      assert.ok(await $('.predict p').isHidden())
      assert.ok(
        await lab.evaluate(
          (el) =>
            el.compareDocumentPosition(document.querySelector('[data-explain]')) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      )
      const before = '我先试试 ' + (i + 1)
      if (examples[q.id]) await $('#experiment [data-reset]:enabled').waitFor()
      await $('#my-guess').fill(before)
      await $('[data-focus]').click()
      await $('#task[data-full]').waitFor()
      assert.equal(await $('[data-passed][data-part]').count(), 0)
      if (q.id === '0.14') {
        await click('0.5B')
        await click('2 字节')
        assert.match(await $('.mini-results').innerText(), /5 亿个参数[\s\S]+1 GB/)
        assert.equal(await $('#task[data-done]').count(), 0)
      }
      if (q.id === '0.05') {
        await $('[data-point="8"]').click()
        assert.match(await $('[data-finish]').innerText(), /4、7/)
        await click('进入挑战')
        assert.ok(await $('[data-point="8"]').isDisabled())
        for (let n = 1; n <= 8; n++) {
          await click('继续推演 →')
          if (n === 3) await click('再提交一份申请')
          if (n === 6) await click('根据「处理中」推测')
          if ([3, 6].includes(n)) {
            assert.ok(await $('.tour [data-go]').isDisabled())
            assert.equal(await $('.stop:visible [data-model]:visible').count(), 0)
            await click(n === 3 ? '查询原申请' : '查有效的换货制度')
          }
        }
        await click('核对来源')
        assert.equal(await $('#task[data-done]').count(), 0)
        await $('[data-proof="0"]').selectOption({ label: '订单服务回执' })
        await $('[data-proof="1"]').selectOption({ label: '现行制度 S10-P' })
        await click('核对来源')
      } else if (examples[q.id]) await runMini(lab, q.id)
      else if (Number(q.id.slice(2)) >= 20) await runAction(lab, q.id)
      else {
        for (const label of actions[q.id]) await click(label)
        await finishMini(lab, q.id)
      }
      await $('#task[data-done]').waitFor()
      if (q.id === '0.04') {
        await $('[data-cut]').check()
        assert.doesNotMatch(await $('[data-answer]').innerText(), /外箱/)
        await $('[data-cut]').uncheck()
        assert.match(await $('[data-answer]').innerText(), /外箱/)
      }
      await $('[data-output]').click()
      assert.ok(await p.evaluate(() => document.activeElement?.closest('.activity') !== null), q.id)
      await fits()
      assert.ok(await lab.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), q.id)
      if ([0, 15, 23].includes(i)) await shot('step-' + (i + 1))
      await $('[data-controls]').click()
      await p.keyboard.press('Escape')
      assert.ok(await $('[data-focus]:focus').count())
      assert.equal(await $('header[inert]').count(), 0)
      assert.match(await $('[data-mine]').innerText(), new RegExp(before))
      await $('#check').getByRole('button', { name: q.yes, exact: true }).click()
      assert.equal(await $('[data-part][data-passed]').count(), 2)
      const [, right, wrong] = challenges[q.id].transfer
      await $('#transfer').getByRole('button', { name: wrong, exact: true }).click()
      assert.match(await $('#transfer [role=status]').innerText(), /再试/)
      if (!i) {
        await go('/me/')
        await $('#review a[href="/start/0.07/#transfer"]').click()
        await $('#transfer button:enabled').first().waitFor()
        assert.ok((await $('#transfer [role=status]').innerText()).includes(wrong))
      }
      await $('#transfer').getByRole('button', { name: right, exact: true }).click()
      assert.equal(await $('[data-part][data-passed]').count(), 3)
      await fits()
      if (i < primer.length - 1) await $('[data-next]').click()
    }
    await go('/start/')
    assert.match(await $('[data-primer-progress]').innerText(), /三项完成 24 \/ 24/)
    await $('[data-primer-start]').click()
    await $('#map[aria-busy="false"]').waitFor()
    assert.equal(await $('[data-result="完成"]').count(), 72)
    await shot('progress')
    const [backup] = await Promise.all([p.waitForEvent('download'), $('#backup').click()])
    await p.evaluate(() => localStorage.clear())
    await go('/me/')
    await $('#map[aria-busy="false"]').waitFor()
    assert.equal(await $('[data-result="完成"]').count(), 0)
    p.once('dialog', (d) => d.accept())
    await $('#restore').setInputFiles(await backup.path())
    await p.getByText('导入完成。', { exact: true }).waitFor()
    assert.equal(await $('[data-result="完成"]').count(), 72)
    assert.match(await $('#design').innerText(), /3 \/ 3/)
    assert.deepEqual(errors, [])
    console.log(
      '单一浏览器从零起步完成 24 个动手任务、48 道题、72 格进度、错题回访和毕业作品备份恢复',
    )
  } catch (err) {
    console.error(p.url(), errors)
    await shot('failed')
    throw err
  } finally {
    await p.close()
  }
}
