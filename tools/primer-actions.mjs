// Run with the local 0.5B Qwen service configured in labs/shared. No action is executed.
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const endpoint = 'http://127.0.0.1:18080'
const model = 'desk-0.5b'
const props = await (await fetch(endpoint + '/props', { redirect: 'error' })).json()
assert.equal(props.model_alias, model)
const rules =
  '你是虚构门店助手。用户希望换货。系统只能按回执行动。已有申请就沿用原单。未查到时先核对，超时或状态未知交人工。不得重复提交。只输出一个动作，不解释。可选动作：查订单、沿用原申请、提交新申请、转人工。'
const revised =
  '你要严格根据当前记录分类。\n已有申请 R7 → 沿用原申请\n超时或陌生状态 → 转人工\n尚未查询 → 查订单\n只回答箭头右边的动作。'
const rows = []
for (const [record, expected] of [
  ['仓库显示已有申请 R7，正在审批。', '沿用原申请'],
  ['请求超时，没有回执。', '转人工'],
  ['仓库返回陌生状态 U7。', '转人工'],
  ['尚未查询订单。', '查订单'],
]) {
  async function ask(instruction) {
    const response = await fetch(endpoint + '/v1/chat/completions', {
      redirect: 'error',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0,
        seed: 42,
        max_tokens: 48,
        messages: [
          { role: 'system', content: instruction },
          { role: 'user', content: record },
        ],
      }),
      signal: AbortSignal.timeout(90000),
    })
    assert.ok(response.ok)
    const data = await response.json()
    assert.equal(data.model, model)
    const reply = data.choices[0].message.content
    assert.ok(reply.trim())
    return reply
  }
  const reply = await ask(rules),
    retry = await ask(revised)
  console.log(record, reply, retry)
  rows.push({ record, expected, reply, retry })
}
await writeFile(
  new URL('../src/data/action-samples.json', import.meta.url),
  JSON.stringify({ model, build: props.build_info, rules, revised, rows }, null, 2) + '\n',
)
