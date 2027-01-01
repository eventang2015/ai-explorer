import { chat, type Message } from '../shared/model.ts'
import { documents, type Policy } from '../04/data.ts'
import { save } from '../04/store.ts'
import { live } from './pipeline.ts'

// 只允许明确列入本课清单的虚构样本。即使外部调用者伪造 exportable，也不能夹带改写内容。
const sample = documents.find((d) => d.id === 'S10-P')!
const question = '音箱到货破损，换货要拍什么？'
export function minimize(rows: Policy[]): Message[] {
  if (
    !rows.length ||
    rows.some(
      (d) =>
        !live(d, 'A') ||
        !d.exportable ||
        d.id !== sample.id ||
        d.version !== sample.version ||
        d.body !== sample.body,
    )
  )
    throw new Error('片段未获准外发')
  return [{ role: 'user', content: question + '\n仅根据以下制度回答。\n' + sample.body }]
}

export default async function run() {
  const messages = minimize([sample])
  const forbidden = documents.find((d) => d.id === 'S10-N')!
  let blocked = false
  try {
    minimize([forbidden])
  } catch {
    blocked = true
  }
  if (!blocked) throw new Error('禁发样本未拦截，停止实验')
  console.log('出站清单', messages, '禁发样本已拦截', blocked)
  const local = await chat(messages, { size: 'large', maxTokens: 64, temperature: 0 })
  const { LAB_514_SEND, LAB_514_URL, LAB_514_MODEL, LAB_514_KEY } = process.env
  let cloud: string | null = null
  if (LAB_514_SEND === 'yes') {
    if (!LAB_514_URL || !LAB_514_MODEL || !LAB_514_KEY)
      throw new Error('请填写选修课专用 HTTPS 地址、模型和密钥')
    const url = new URL(LAB_514_URL)
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
      throw new Error('请使用不含凭据和参数的 HTTPS 地址')
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + LAB_514_KEY },
      body: JSON.stringify({ model: LAB_514_MODEL, messages, max_tokens: 64, temperature: 0 }),
      signal: AbortSignal.timeout(60_000),
      redirect: 'error',
    })
    if (!response.ok) throw new Error('云端请求失败 ' + response.status)
    const data = await response.json()
    if (typeof data?.choices?.[0]?.message?.content !== 'string')
      throw new Error('云端回复格式异常')
    cloud = data.choices[0].message.content
  }
  console.log({ local: local.text, cloud: cloud ?? '预览模式，未外发' })
  save('5.14', {
    messages,
    blocked,
    local,
    cloud,
    cloudModel: cloud === null ? null : LAB_514_MODEL,
  })
}
