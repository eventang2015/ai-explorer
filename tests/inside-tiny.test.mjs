import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fitTiny,
  starter,
  readTiny,
  fitCards,
  validSnapshot,
} from '../src/components/InsideTinyModel.ts'
import samples from '../src/data/primer-tokens.json' with { type: 'json' }

test('短语模型从零更新真实得分，冻结生成不改参数', () => {
  const one = fitTiny({ counts: starter, epochs: 1 })
  const learned = fitTiny({ counts: starter, epochs: 20 })
  assert.ok(Math.abs(one.get('已经').logits[0] - 0.15) < 1e-10)
  assert.ok(learned.get('已经').loss < one.get('已经').loss)
  const copy = structuredClone(learned)
  const path = ['申请']
  for (let i = 0; i < 3; i++) path.push(readTiny(learned, path.at(-1), 1, null).next)
  assert.deepEqual(path, ['申请', '已经', '提交', '停止'])
  assert.equal(readTiny(learned, '进度', 1, null), null)
  assert.equal(readTiny(learned, '已经', 1, 0.85).next, '撤销')
  assert.equal(readTiny(learned, '已经', 0.2, 0.85).next, '提交')
  assert.deepEqual(learned, copy)
  assert.equal(
    readTiny(fitTiny({ counts: [0, 4, 1, 1], epochs: 20 }), '已经', 1, null).next,
    '撤销',
  )
  assert.equal(readTiny(fitTiny({ counts: [0, 0, 1, 1], epochs: 20 }), '已经', 1, null), null)
  assert.equal(fitTiny({ counts: [0, 0, 0, 0], epochs: 20 }).size, 0)
})
test('拒绝损坏的训练设置和空样本', () => {
  assert.equal(validSnapshot({ counts: starter, epochs: 20 }), true)
  for (const x of [
    null,
    {},
    { counts: [0, 0, 0, 0], epochs: 1 },
    { counts: starter, epochs: 1000 },
    { counts: [3, -1, 0, 0], epochs: 1 },
  ])
    assert.equal(validSnapshot(x), false)
})
test('考试卡不参加训练，颜色线索导致训练和考试分化', () => {
  const misleading = fitCards(10, true),
    clean = fitCards(10, false)
  assert.ok(misleading.trainError < 0.001 && misleading.heldError > 2)
  assert.ok(clean.trainError === clean.heldError && clean.heldError < 0.05)
})
test('实测片段含非完整字符，拼合字节后全部还原', () => {
  assert.ok(samples.length >= 10)
  for (const sample of samples) {
    assert.equal(sample.slices.length, sample.ids.length)
    const bytes = sample.slices.flatMap((s) =>
      s.startsWith('字节 ')
        ? s.slice(3).split(' ').map(Number)
        : Array.from(new TextEncoder().encode(s)),
    )
    assert.equal(
      new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes)),
      sample.text,
    )
  }
})
