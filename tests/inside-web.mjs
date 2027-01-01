import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

export async function insideChecks(browser, baseURL, out) {
  mkdirSync(out, { recursive: true })
  for (const width of [320, 1280]) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: 860 },
      reducedMotion: width === 320 ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(15000)
    const root = page.locator('#experiment')
    const extension = root.locator('.inside')
    const result = root.locator('.mini-results')
    const button = (label, scope = root) => scope.getByRole('button', { name: label, exact: true })
    const click = async (...labels) => {
      for (const s of labels) await button(s).click()
    }
    const check = async (pattern, scope = extension) =>
      assert.match(await scope.innerText(), pattern, page.url() + ' ' + String(pattern))
    const slider = async (s, n) => root.getByRole('slider', { name: s, exact: true }).press(n)
    const open = async (id, expand = true) => {
      const url = '/start/' + id + '/'
      assert.equal((await page.goto(url)).status(), 200, url)
      await root.locator('[data-reset]:enabled').waitFor()
      assert.equal(await result.locator('strong').count(), 1)
      if (expand) await extension.locator('summary').first().click()
    }
    const verify = async (shot = false) => {
      const id = await root.getAttribute('data-primer-lab')
      assert.deepEqual(errors, [], id)
      assert.deepEqual(
        await root.evaluate((el) =>
          [
            document.documentElement,
            el,
            ...el.querySelectorAll('.inside-grid,.inside-note,.mini-inputs,.mini-results'),
          ]
            .filter((n) => n.scrollWidth > n.clientWidth + 1)
            .map((n) => [n.className, n.scrollWidth, n.clientWidth]),
        ),
        [],
        id + ' ' + width,
      )
      if (shot) {
        // The fixed navigation crosses tall element captures. Expand only for evidence, after layout checks.
        const size = page.viewportSize()
        await page.setViewportSize({
          width,
          height: Math.ceil((await root.boundingBox()).height) + 400,
        })
        await root.evaluate((node) => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await root.screenshot({
          path: out + '/inside-' + id + '-' + width + '.png',
          animations: 'disabled',
        })
        await page.setViewportSize(size)
      }
      await root.locator('[data-reset]').click()
      assert.equal(await root.locator('details[open]').count(), 0)
    }
    try {
      await open('0.07', false)
      assert.equal(await button('语言模型续写').count(), 0)
      await click('不用换，退钱吧', '历史计票', '改标签，第2张，不想换，退钱')
      await check(/退款柜台/, result)
      await click('手写条件')
      await check(/换货柜台/, result)
      await root.locator('summary').filter({ hasText: '再看两种复杂方法' }).click()
      await click('多层分类网络')
      await check(/深度学习/, result)
      await verify()

      await open('0.13')
      await click('验图', '语言生成')
      await check(/再想一想/)
      await click('深度分类', '验单', '专家规则', '分流', '计票学习', '写信', '语言生成')
      await check(/归对了 4 \/ 4/)
      await verify()

      await open('0.14', false)
      await check(/0\.64/, root)
      await slider('换货线索的权重', 'End')
      await check(/² = 0/, root)
      await click('不换了，退款')
      await check(/² = 1/, root)
      await verify()

      await open('0.08', false)
      await click('训练一步')
      await check(/0\.433/, result)
      await click('自动训练')
      await result.getByText(/^第 ([2-9]|1[0-2]) 步$/).waitFor()
      await click('冻结权重')
      await click('能换一个吗', '不换了，退钱')
      await check(/预测 换货/, result)
      await click('只用两张退款样本微调', '训练一步', '冻结权重')
      await click('能换一个吗')
      await check(/预测 退款/, result)
      await extension.locator('summary').filter({ hasText: '换成计票表' }).click()
      await click('加一张退款', '推理', '推理')
      await check(/平票/)
      await check(/样本仍是 4 张/)
      await verify(true)

      await open('0.15')
      await check(/71134 · 81668 · 71134 · 81668/)
      const custom = root.getByRole('textbox', { name: '自己输入' })
      await custom.fill('换货！😂 4')
      await click('按词切')
      await check(/5 片/, result)
      await check(/没有实测记录/)
      await click('第 3 片，😂')
      await check(/ID 是 129514/, result)
      await click('📦🎵')
      await check(/146014 · 145202/)
      await verify()

      await open('0.09')
      await click('已经')
      await check(/2\.25, 0\.25/)
      await check(/99\.966%/, result)
      await check(/0\.034%/, result)
      await slider('第一候选的输出权重', 'Home')
      await check(/下一片选「撤销」/, result)
      await check(/26\.894%/, result)
      await click('回到默认打分')
      await slider('末片关注倍数', 'End')
      await check(/3, 0\.14/)
      await click('自动生成', '暂停')
      await check(/第 1 步候选/, result)
      await click('继续生成')
      await check(/第 1 步候选/, result)
      await result.locator('strong').filter({ hasText: '已经提交' }).waitFor()
      await check(/第 3 步候选|最后一次候选/, result)
      await result.getByText(/最后一次候选/).waitFor()
      await click('退一步')
      await click('句号得分更高')
      await check(/再看停止/, result)
      assert.equal(await page.locator('#task[data-done]').count(), 0)
      await click('停止得分更高')
      await click('退一步')
      await check(/第 2 步候选/, result)
      await click('生成下一片', '生成下一片')
      await check(/停止标记/, result)
      await verify(true)

      await open('0.02', false)
      await click('抽 1 次')
      await check(/共 1 次/, result)
      await click('抽 10 次', '抽 100 次')
      const initial = await result.locator('[data-hit=true]').count()
      assert.ok(initial > 0 && initial < 100)
      await slider('采样温度', 'Home')
      assert.ok((await result.locator('[data-hit=true]').count()) > initial)
      await check(/共 100 次/, result)
      await click('签收 9 票')
      await check(/共 100 次/, result)
      await page
        .locator('#task [data-snapshot]')
        .filter({ hasText: /模拟抽中/ })
        .waitFor({ state: 'attached' })
      await click('第 6 讲的提交和撤销')
      await check(/高于 99\.999%/, result)
      await check(/低于 0\.001%/, result)
      await verify()

      await open('0.10', false)
      await click('附上预计时间')
      await extension.locator('summary').click()
      const labels = extension.locator('fieldset')
      for (const i of [0, 1, 2]) await button('有依据', labels.nth(i)).click()
      assert.equal(await button('按证据改写').isDisabled(), true)
      await button('夸大预计', labels.nth(2)).click()
      await click('按证据改写')
      await check(/已获批准，预计周五送到/)
      await verify()

      await open('0.01', false)
      await click('同一订单的回执')
      await extension.locator('summary').first().click()
      await extension.getByRole('checkbox', { name: '模型写草稿' }).uncheck()
      await check(/已受理/)
      await extension.getByRole('checkbox', { name: '工具查仓库' }).uncheck()
      await check(/状态待核对/)
      await verify()

      await open('0.16', false)
      await click('AX1234', '语言模型 API', '发送请求')
      await result.locator('strong').filter({ hasText: '缺物流依据' }).waitFor()
      assert.equal(await page.locator('#task[data-done]').count(), 0)
      await click('订单 API', '发送请求')
      await result.locator('strong').filter({ hasText: '运输中' }).waitFor()
      await verify()

      await open('0.11', false)
      await click('店员写的描述')
      await root.getByRole('textbox', { name: '自己写描述' }).fill('圆形网罩')
      await check(/文字提到右下\s*没有/, result)
      await check(/提到圆形和网罩\s*是/, result)
      await verify()

      await open('0.12')
      await click('查询超时', '云端推理')
      for (const c of await extension.getByRole('checkbox').all()) await c.check()
      await check(/门店、云端模型、远端日志/)
      await click('本机推理', '不查单')
      await check(/单号离开设备的去向 · 远端日志/)
      await verify()

      await open('0.18')
      await slider('窗口容量', 'Home')
      await check(/不能发送/)
      await slider('窗口容量', 'End')
      await check(/还可放/)
      await extension.getByRole('button', { name: /^回答要求/ }).click()
      await check(/材料足够/)
      await click('重新带入上面的选择')
      await check(/缺少回答要求/)
      await verify()

      await open('0.19')
      await click('核对分数')
      await check(/再数一次/)
      for (let i = 0; i < 4; i++) await slider('什么时候能换货得分', 'ArrowRight')
      await slider('退款到账时间得分', 'ArrowRight')
      await click('核对分数')
      await check(/两个分数都对/)
      const graph = extension.locator('.inside-map')
      await graph.scrollIntoViewIfNeeded()
      const box = await graph.boundingBox()
      await page.mouse.move(box.x + (box.width * 158) / 246, box.y + (box.height * 150) / 212)
      await page.mouse.down()
      await page.mouse.move(box.x + (box.width * 62) / 246, box.y + (box.height * 54) / 212, {
        steps: 6,
      })
      await page.mouse.up()
      await check(/换货更近/)
      await slider('退款坐标', 'End')
      await slider('换货坐标', 'Home')
      await check(/退款更近/)
      await verify(true)
      console.log(width, '14 个通识实验的进阶操作、交叉对照、异常结果与复位通过')
    } finally {
      await page.close()
    }
  }
}
if (import.meta.main) {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
  try {
    await insideChecks(browser, process.argv[2] ?? 'http://127.0.0.1:4326/', '.local/review6a')
  } finally {
    await browser.close()
  }
}
