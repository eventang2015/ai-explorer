import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadSkill } from './skill.ts'
test('6.14 发现元数据，只为字面匹配载入指令，否定句会误触发', async () => {
  const miss = await loadSkill('查退款进度')
  assert.equal(miss.name, 'exchange-check')
  assert.equal(miss.body, '')
  const hit = await loadSkill('音箱破损，换货拍什么？')
  assert.match(hit.body, /缺少确认/)
  assert.equal((await loadSkill('不换货')).body, hit.body)
})
