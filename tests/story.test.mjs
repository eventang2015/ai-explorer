import test from 'node:test'
import assert from 'node:assert/strict'
import { primer } from '../src/data/primer.ts'
import { challenges } from '../src/data/challenges.ts'
import { retrieve } from '../src/lib/policy-demo.ts'
import { originalTickets, routeTickets, primerLabs } from '../src/data/primer-labs.ts'
import { grade, initialReceipt, recover, assess } from '../src/lib/assembly.ts'
import { simulate } from '../src/lib/action-loop.ts'
import tokens from '../src/data/primer-tokens.json' with { type: 'json' }
import replies from '../src/data/primer-replies.json' with { type: 'json' }

const get = (id) => primer.find((q) => q.id === id)
const text = (id) => get(id).parts.flat().join('')

test('通识按故事顺序引入新概念，旧收藏编号不作为下一讲序号', () => {
  assert.deepEqual(
    primer.map((q) => Number(q.id.slice(2))),
    [7, 13, 14, 8, 15, 9, 2, 10, 1, 16, 11, 12, 17, 18, 3, 19, 4, 20, 21, 22, 23, 24, 5, 6],
  )
  const bridges = [
    ['0.07', /AI|机器学习/, '0.13', /深度学习/],
    ['0.09', /选|抽|签收/, '0.02', /采样/],
    ['0.10', /核对|应用|查到/, '0.01', /ChatGPT/],
    ['0.12', /提示|派活|要求|任务/, '0.17', /Prompt/],
    ['0.03', /资料|制度|相近/, '0.19', /Embedding/],
    ['0.04', /查询|订单|签收/, '0.20', /Function Calling/],
    ['0.24', /九|协作/, '0.05', /站/],
  ]
  for (const [id, question, next, idea] of bridges) {
    assert.match(get(id).next, question, id)
    assert.match(text(next), idea, next)
  }
})

test('每讲都有单独的操作、提示和新场景，理解与迁移题选项长度接近', () => {
  assert.deepEqual(Object.keys(challenges).sort(), primer.map((q) => q.id).sort())
  const prompts = new Set()
  const tasks = new Set()
  for (const lesson of primer) {
    const { id, guess, check, yes, no, why } = lesson
    const { task, hint, transfer } = challenges[id]
    assert.ok(lesson.parts.length >= 3 && lesson.walk.length === 4, id)
    assert.ok(task.trim() && hint.trim() && task !== hint, id)
    assert.ok(!tasks.has(task), id)
    tasks.add(task)
    for (const [ask, right, wrong, explanation] of [[check, yes, no, why], transfer]) {
      assert.ok(ask && ask !== guess && !prompts.has(ask), id)
      prompts.add(ask)
      assert.ok(right && wrong && right !== wrong && explanation, id)
      assert.ok(Math.abs([...right].length - [...wrong].length) <= 4, id + ' ' + ask)
      assert.ok(!lesson.hook.includes(right) && !lesson.hook.includes(wrong), id)
    }
  }
})

test('两批便签分开验证，纠正标签与增加样本不是同一组操作', () => {
  const cards = originalTickets.map((t) =>
    t.message === '不想换，退钱' ? { ...t, label: '退款' } : t,
  )
  assert.deepEqual(routeTickets([1, 1], originalTickets).bars, [
    ['换货', 2],
    ['退款', 1],
  ])
  assert.deepEqual(routeTickets([1, 1], cards).bars, [
    ['换货', 1],
    ['退款', 2],
  ])
  assert.match(routeTickets([1, 0], cards).verdict, /退款/)
  const count = primerLabs['0.08'].run
  assert.deepEqual(count([2, 0, 0]).bars, [
    ['换货', 2],
    ['退款', 3],
  ])
  assert.match(count([2, 0, 1]).verdict, /退款/)
  assert.match(text('0.08'), /不想换了，退钱/)
})

test('查证任务逐项复算，切片丢失会在同一生效版本下漏拍一张', () => {
  assert.match(challenges['0.04'].task, /换个说法/)
  assert.match(text('0.04'), /前半段/)
  const lost = retrieve(1, true, false)
  assert.equal(lost.source, '')
  const full = retrieve(1, true, true)
  const cut = retrieve(1, true, true, true)
  assert.equal(full.source, 'S10-P@2')
  assert.equal(cut.source, full.source)
  assert.match(full.answer, /机身破损处和外箱面单/)
  assert.doesNotMatch(cut.answer, /外箱面单/)
})

test('按原号找回回执和换号重试对照，毕业课提示的方案能通过演练', () => {
  const ledger = [initialReceipt]
  const resume = recover(ledger, 'E1')
  assert.equal(resume.receipt, 'R8')
  assert.equal(resume.receipts.length, 1)
  assert.equal(recover(ledger, 'E2', 'retry').receipts.length, 2)
  assert.match(text('0.24'), /E1/)
  const parts = ['llm', 'rag', 'tool', 'workflow', 'harness']
  const full = grade(parts)
  assert.equal(full.length, 6)
  assert.ok(full.every((result) => result.pass))
  assert.ok(grade(parts.slice(0, -1)).some((result) => result.name === '超时恢复' && !result.pass))
})

test('从一张便签到三张平均误差，演算结果与讲稿对应', () => {
  assert.match(text('0.14'), /0\.5B/)
  for (const value of [0.2, 0.8]) {
    assert.ok(text('0.14').includes(((1 - value) ** 2).toFixed(2)))
  }
  const next = (0.2 + (1 + 1 + 0) / 3) / 2
  assert.ok(text('0.08').includes(next.toFixed(3)))
  assert.match(text('0.08'), /预训练/)
  assert.match(text('0.08'), /五张/)
})

test('分词回放、生成打分、抽签概率分开验证', () => {
  const record = tokens.find((s) => s.text === '换货换货')
  assert.ok(text('0.15').includes(record.ids.join('、')))
  assert.match(text('0.15'), /82、82/)
  const summary = [(1 + 0 + 4 * 2) / 4, (0 + 1 + 0 * 2) / 4]
  assert.ok(text('0.09').includes(summary[0].toString()))
  assert.ok(text('0.09').includes(summary[1].toString()))
  assert.deepEqual(
    summary.map((n) => n * 4),
    [9, 1],
  )
  assert.ok(text('0.02').includes(((100 * 7 ** 2) / (7 ** 2 + 3 ** 2)).toFixed(1) + '%'))
})

test('提示词反例来自回放，向量得分不能弥补缺失条款', () => {
  assert.ok(replies.samples.some((m) => m.replies.some((r) => r.text.includes('R7日'))))
  assert.match(text('0.17'), /R7日/)
  assert.ok(replies.samples.some((m) => m.replies.some((r) => r.text.includes('不便告知'))))
  const byMeaning = retrieve(1, true, false, false, true)
  assert.deepEqual(
    byMeaning.rows.filter((row) => !row.filtered).map((row) => row.score),
    [0.9, 0.1],
  )
  assert.equal(byMeaning.source, 'S10-P@2')
  assert.doesNotMatch(retrieve(1, true, false, true, true).answer, /外箱面单/)
  assert.equal(retrieve(1, true, false, false, true, true).source, '')
})

test('新任务的选路、来源及三张毕业委托能核对，超额权限无法通过', () => {
  assert.doesNotMatch(challenges['0.23'].hint, /下一步/)
  assert.equal(simulate('已有申请', ['查订单', '沿用原申请']).reused, true)
  assert.equal(simulate('查单超时', ['查订单', '沿用原申请']).reused, false)
  assert.match(challenges['0.05'].task, /核对来源/)
  const check = (id, parts, canRead, canWrite) =>
    assess(id, { parts, canRead, canWrite, tested: true }).every((s) => s.pass)
  assert.ok(check('policy', ['rag', 'llm'], false, false))
  assert.ok(check('order', ['tool'], true, false))
  assert.ok(!check('order', ['tool'], true, true))
  const set = ['rag', 'llm', 'tool', 'workflow', 'harness']
  assert.ok(check('exchange', set, true, true))
  assert.ok(!check('exchange', [...set, 'memory', 'mcp'], true, true))
})

test('第 6 讲到第 7 讲区分输入份额、原始得分、抽取概率及新一轮的终止分数', () => {
  const front = text('0.09'),
    draw = text('0.02')
  assert.match(front, /1\/4.*2\/4/)
  const first = [2.25 * 4, 0.25 * 4]
  const probability = (a, b, t) => 1 / (1 + Math.exp((b - a) / t))
  for (const [a, b, t, digits] of [
    [...first, 1, 3],
    [Math.log(7), Math.log(3), 0.4, 2],
    [Math.log(7), Math.log(3), 0.5, 1],
  ]) {
    assert.ok(draw.includes((100 * probability(a, b, t)).toFixed(digits) + '%'))
  }
  const x = (1 + 4 + 2 * 2) / 5,
    y = (1 + 2 * 2) / 5
  assert.ok(front.includes((2 * x + 2 * y).toFixed(1)))
  assert.ok(front.includes(x.toFixed(1)))
  assert.match(get('0.09').next, /9 和 1/)
})

test('第 14 讲核算短句保留的字、空格和回复预留量', () => {
  const sizes = ['AX1234 到哪了？', 'AX1234 运输中', '只说已知状态，不猜日期', '据实答，不猜'].map(
    (s) => Array.from(s).length,
  )
  assert.deepEqual(sizes, [11, 10, 11, 6])
  const [problem, proof, long, short] = sizes
  assert.equal(problem + proof + long + 4, 36)
  assert.equal(problem + proof + short + 4, 31)
  assert.match(text('0.18'), /32＋4＝36/)
  assert.match(text('0.18'), /11＋10＋6＋4＝31/)
  assert.match(challenges['0.18'].task, /溢出/)
})

test('新任务需要训练与推理、双服务对照、双路线与授权失败重试', () => {
  assert.match(challenges['0.08'].task, /训练.*冻结.*推理/)
  assert.match(challenges['0.16'].task, /订单 API.*语言模型 API/)
  assert.match(challenges['0.23'].task, /Workflow.*Agent/)
  assert.match(challenges['0.24'].task, /先关.*恢复授权/)
  assert.match(text('0.22'), /自由文字.*人工核对/)
  assert.match(text('0.04'), /两段都在库里/)
})
