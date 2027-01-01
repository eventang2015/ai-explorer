import assert from 'node:assert/strict'
import test from 'node:test'
import { primer, primerGroups } from '../src/data/primer.ts'
import { primerLabs } from '../src/data/primer-labs.ts'
import { introPath, quick } from '../src/data/quick.ts'
import { words } from '../src/data/guide.ts'

test('通识课标识不随阅读顺序改变，原有六讲及其自测编号保留', () => {
  assert.equal(primer.length, 24)
  assert.equal(primer[0].href, '/start/0.07/')
  assert.equal(new Set(primer.map((q) => q.id)).size, 24)
  assert.deepEqual(
    primer
      .filter((q) => Number(q.id.slice(2)) <= 6)
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((q) => q.href),
    quick.map((_, i) => introPath(i + 1)),
  )
  assert.deepEqual(
    primerGroups.flatMap((group) => primer.filter((q) => q.group === group)),
    primer,
  )
  for (const q of primer) {
    assert.equal(q.href, '/start/' + q.id + '/')
    assert.ok(primerGroups.includes(q.group))
    for (const tag of q.tags)
      assert.ok(
        words.some((word) => word.id === tag),
        tag,
      )
    assert.ok(q.guess && q.reveal && q.walk.length && q.parts.length && q.check && q.why)
    assert.notEqual(q.yes, q.no)
    assert.ok(
      Number(q.id.slice(2)) >= 13 ||
        primerLabs[q.id] ||
        ['0.03', '0.04', '0.05', '0.06'].includes(q.id),
    )
  }
})

test('通识演示全部可选组合返回完整说明，修改条件不改变结果栏结构', () => {
  let total = 0
  for (const lab of Object.values(primerLabs)) {
    const labels = lab.run(lab.fields.map(() => 0)).rows.map(([key]) => key)
    const inputs = lab.fields.reduce(
      (arr, [, choices]) => arr.flatMap((a) => choices.map((_, i) => [...a, i])),
      [[]],
    )
    for (const input of inputs) {
      total++
      const { rows, reason, verdict, bars = [] } = lab.run(input)
      assert.deepEqual(
        rows.map(([key]) => key),
        labels,
      )
      assert.ok(rows.every(([, v]) => v) && reason && verdict)
      assert.ok(bars.every(([k, n]) => k && n >= 0))
    }
  }
  assert.equal(total, 55)
})

test('分流从规则到学习，检查多数票、平票、线索和未见过的否定', () => {
  const approaches = [0, 1, 2, 3].map((i) => primerLabs['0.07'].run([i, 0]))
  assert.ok(approaches.every((r) => r.verdict.endsWith('换货柜台')))
  assert.equal(new Set(approaches.map((r) => r.rows[1][1])).size, 4)
  assert.match(primerLabs['0.07'].run([0, 1]).verdict, /换货柜台/)
  assert.match(primerLabs['0.07'].run([2, 1]).verdict, /退款柜台/)
  const vote = primerLabs['0.08'].run
  assert.deepEqual(vote([0, 0, 0]).bars, [
    ['换货', 2],
    ['退款', 1],
  ])
  assert.match(vote([1, 0, 0]).verdict, /平票/)
  assert.match(vote([2, 0, 1]).verdict, /退款/)
  assert.match(vote([0, 1, 0]).verdict, /退款/)
  assert.match(vote([0, 1, 2]).verdict, /换货/)
  assert.match(vote([0, 1, 2]).reason, /否定/)
})

test('前文和采样份额改变输出，不能代替仓库凭据', () => {
  const generate = primerLabs['0.09'].run
  assert.deepEqual(generate([0, 0]).bars, [
    ['照片', 6],
    ['订单号', 4],
  ])
  assert.deepEqual(generate([1, 1]).bars, [
    ['提交', 9],
    ['撤销', 1],
  ])
  assert.match(generate([1, 0]).verdict, /已经提交/)
  const receipt = primerLabs['0.10'].run
  assert.match(receipt([0]).rows[2][1], /冲突/)
  assert.match(receipt([1]).rows[3][1], /未说明/)
  assert.match(receipt([2]).verdict, /预计/)
  assert.match(receipt([3]).rows[1][1], /不匹配/)
  const warehouse = primerLabs['0.01'].run
  assert.equal(warehouse([0]).verdict, warehouse([2]).verdict)
  assert.match(warehouse([1]).verdict, /受理/)
  const sample = primerLabs['0.02'].run
  assert.match(sample([0, 0]).verdict, /发出/)
  assert.match(sample([1, 0]).verdict, /签收/)
  assert.equal(sample([1, 2]).verdict, sample([0, 2]).verdict)
})

test('多模态要核对材料和能力，联网要分开检查模型与门店', () => {
  const image = primerLabs['0.11'].run
  assert.match(image([0, 1]).rows[1][1], /无可用位置/)
  assert.match(image([1, 0]).rows[1][1], /右下角/)
  assert.match(image([2, 0]).verdict, /不支持/)
  assert.match(image([2, 1]).rows[2][1], /图像已传入/)
  const trace = primerLabs['0.12'].run
  assert.match(trace([0, 2]).rows[0][1], /AX1234/)
  assert.match(trace([0, 2]).verdict, /未知/)
  assert.match(trace([1, 0]).verdict, /未知/)
  assert.match(trace([1, 1]).rows[2][1], /运输中/)
  assert.doesNotMatch(trace([1, 1]).rows[2][1], /AX1234/)
})
