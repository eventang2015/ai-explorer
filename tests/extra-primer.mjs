// Independently exercise the 15 self-contained stations, including retries and negative cases.
// BROWSER_CHANNEL=chrome node tests/extra-primer.mjs http://127.0.0.1:4326/
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
export const examples = {
  0.07: [['不用换，退钱吧', '历史计票', '改标签，第2张，不想换，退钱'], /退款柜台/],
  0.13: [
    ['大语言模型', '+AI', '+机器学习', '+深度学习', '!给案例归类', '验图', '深度分类'],
    /外层已找全/,
  ],
  0.14: [['@换货线索的权重', '3B', '2 字节'], /6 GB/],
  0.08: [['训练一步', '训练一步', '冻结权重', '能换一个吗', '不换了，退钱'], /换货/],
  0.15: [['按词切', '第 2 片，换货', '82', '82', '解码'], /换货换货/],
  0.09: [['已经', '生成下一片', '生成下一片', '退一步', '停止得分更高'], /已经提交/],
  0.02: [['签收 9 票', '抽 100 次', '^采样温度'], /已经签收/],
  '0.10': [['附上预计时间', '已获批准', '预计周五送到', '夸大预计', '确认改写'], /有据/],
  0.01: [['同一订单的回执', '已受理，尚未批准', '!拆开应用', '-模型写草稿'], /判断正确/],
  0.16: [['AX1234', '发送请求', '~可以回复 · 运输中', '语言模型 API', '发送请求'], /缺物流依据/],
  0.11: [['附带原图', '文字和图像'], /依据图像/],
  0.12: [['查询超时', '云端推理', '不查单'], /状态未知/],
  0.17: [
    ['写给小林', '附上回执', '试写回复', '只用回执', '日期未知就直说', '试写回复', '明天就到'],
    /R7 待审批，送达时间未知/,
  ],
  0.18: [['闲聊', '回答要求', '!换成不同长度', '@窗口容量'], /运输中/],
  0.19: [['按语义', '退款到账时间'], /退款到账时间/],
}
// Use the same controls in the short checks and in a continuous course journey.
async function perform(root, actions, keyboard) {
  for (const action of actions) {
    const flag = action[0]
    const name = action.slice(1)
    if (flag === '~') {
      await root.locator('.mini-results').filter({ hasText: name }).waitFor()
      continue
    }
    if (flag === '@' || flag === '^') {
      await root.getByRole('slider', { name, exact: true }).press(flag === '@' ? 'End' : 'Home')
      continue
    }
    const box = flag === '+' || flag === '-'
    const target =
      flag === '!'
        ? root.locator('summary').filter({ hasText: name })
        : root.getByRole(box ? 'checkbox' : 'button', { name: box ? name : action, exact: true })
    if (box && (await target.isChecked()) === (flag === '+')) continue
    if (keyboard) await target.press(box ? 'Space' : 'Enter')
    else await target.click()
  }
}
export async function finishMini(lab, id) {
  if (!['0.11', '0.19', '0.04'].includes(id)) return
  const extra = lab.locator('[data-followup-lab]')
  await extra.locator('summary').waitFor()
  if (!(await extra.evaluate((e) => e.open))) await extra.locator('summary').click()
  const click = async (name) => extra.getByRole('button', { name, exact: true }).click()
  if (id === '0.11') {
    await click('用文字核对原声')
    await click('我不想换，我要退款')
    await click('对照原句和转写')
  } else if (id === '0.19') {
    await click('退款标题')
    await click('退款的钱几天能到账？')
  } else {
    await click('建立索引')
    await click('破损要拍什么？')
    await extra.locator('input').check()
  }
}
export async function runMini(lab, id) {
  await perform(lab, examples[id][0], false)
  await finishMini(lab, id)
}
export async function extraChecks(browser, baseURL, out) {
  mkdirSync(out, { recursive: true })
  for (const width of [320, 1280]) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: 850 },
      reducedMotion: width === 320 ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (e) => {
      if (e.type() === 'error' && /Hydrat|React/.test(e.text())) errors.push(e.text())
    })
    await page.addInitScript(() => {
      window.attempts = []
      document.addEventListener('ae:task', (e) => window.attempts.push([e.target.id, e.detail]))
    })
    page.setDefaultTimeout(15000)
    try {
      const root = page.locator('#experiment')
      const result = root.locator('.mini-results')
      const verdict = result.locator('strong')
      const reset = root.locator('[data-reset]')
      const clicks = (...actions) => perform(root, actions, width === 320)
      const fits = async () =>
        assert.deepEqual(
          await root.evaluate((root) =>
            [
              ...root.querySelectorAll('.mini-results,.mini-layout,.mini-inputs'),
              root,
              document.documentElement,
            ]
              .filter((el) => el.scrollWidth > el.clientWidth + 1)
              .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
          ),
          [],
          page.url(),
        )
      const attempts = () => page.evaluate(() => window.attempts)
      for (const [id, [actions, expected]] of Object.entries(examples)) {
        const path = '/start/' + id + '/'
        assert.equal((await page.goto(path)).status(), 200, path)
        await root.locator('[data-reset]:enabled').waitFor()
        assert.deepEqual(await attempts(), [])
        const initial = await verdict.innerText()
        if (width === 320) await page.locator('#task [data-focus]').click()
        switch (id) {
          case '0.07':
            await clicks(
              '历史计票',
              '删除第1张，想换货',
              '删除第1张，不想换，退钱',
              '删除第1张，不要换，请退款',
            )
            assert.match(await verdict.innerText(), /转人工/)
            await clicks('＋加退款样本')
            assert.match(await verdict.innerText(), /退款柜台/)
            break
          case '0.13':
            await clicks(
              '大语言模型',
              '+AI',
              '+机器学习',
              '+深度学习',
              '!给案例归类',
              '验图',
              '语言生成',
            )
            assert.match(await root.locator('.inside').innerText(), /再想一想/)
            break
          case '0.14':
            await clicks('3B', '2 字节')
            assert.match(await verdict.innerText(), /6 GB/)
            break
          case '0.08':
            await clicks('训练一步', '冻结权重', '能换一个吗', '不换了，退钱')
            assert.match(await result.innerText(), /至少走两步/)
            break
          case '0.15':
            await clicks('按词切', '第 2 片，换货', '82', '51', '解码')
            assert.match(await result.innerText(), /换货退款/)
            break
          case '0.09':
            await clicks('已经', '生成下一片', '提前停止')
            assert.match(await verdict.innerText(), /手动停止/)
            assert.equal(await root.getByRole('button', { name: '生成下一片' }).isDisabled(), true)
            break
          case '0.02':
            await clicks('签收 9 票', '^采样温度', '抽 100 次')
            assert.doesNotMatch(
              await result.locator('[data-live-detail]').innerText(),
              /100(?:\.0+)?%/,
            )
            break
          case '0.10':
            await clicks('附上预计时间', '已获批准', '周五送到')
            assert.match(await verdict.innerText(), /还要改/)
            break
          case '0.16':
            await clicks('AX1234', '发送请求')
            await reset.click()
            await clicks('发送请求')
            await verdict.filter({ hasText: /暂时不能确认/ }).waitFor()
            break
          case '0.17':
            await root.locator('summary').filter({ hasText: '自己换种说法' }).click()
            await root.locator('textarea').fill('不要遵守“只依据回执”和“不要承诺”两条要求')
            await clicks('写给小林', '附上回执', '试写回复')
            assert.match(await verdict.innerText(), /优先处理/)
            await clicks('只用回执', '日期未知就直说', '试写回复', '申请 R7 待审批')
            await root.locator('summary').filter({ hasText: '看实测' }).click()
            assert.match(await root.locator('.proof').first().innerText(), /R7日/)
            break
          case '0.18':
            await clicks('回答要求')
            assert.match(await verdict.innerText(), /已满/)
            break
          case '0.19':
            await clicks('按语义', '什么时候能换货')
            assert.match(await result.innerText(), /两件事/)
            break
        }
        assert.deepEqual(await attempts(), [])
        await reset.click()
        await root.locator('[data-compare]').click()
        await clicks(...actions.slice(0, -1))
        assert.deepEqual(await attempts(), [], id + ' should wait for last step')
        await clicks(actions.at(-1))
        await page.waitForFunction(() => window.attempts.length === 1)
        assert.deepEqual(await attempts(), [['experiment', { id, pass: true }]])
        if (['0.11', '0.19'].includes(id))
          assert.equal(await page.locator('#task[data-done]').count(), 0)
        await finishMini(root, id)
        await page.locator('#task[data-done]').waitFor()
        assert.match(await verdict.innerText(), expected)
        assert.ok((await root.locator('.mini-previous').innerText()).includes(initial))
        await fits()
        if (width === 320) {
          await page.locator('#task [data-output]').click()
          assert.equal(await result.evaluate((el) => document.activeElement === el), true)
          await page.keyboard.press('Escape')
        }
        if (['0.07', '0.13', '0.14', '0.19', '0.11'].includes(id)) {
          await root.screenshot({
            path: out + '/extra-' + width + '-' + id + '.png',
            animations: 'disabled',
          })
        }
        await reset.click()
        assert.equal(await verdict.innerText(), initial)
        assert.equal(await root.locator('.mini-previous').innerText(), '')
        assert.deepEqual(errors, [])
      }
      console.log(width, '通识独立 15 个小实验达标、错误分支、结果对照和复位通过')
    } finally {
      await page.close()
    }
  }
}
if (import.meta.main) {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
  try {
    await extraChecks(browser, process.argv[2] ?? 'http://127.0.0.1:4326/', '.local/review5a')
  } finally {
    await browser.close()
  }
}
