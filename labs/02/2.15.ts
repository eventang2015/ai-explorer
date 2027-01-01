import { save } from '../shared/report.ts'
import { stream, streamAt } from '../shared/stream.ts'
import { extractMessages } from './orders.ts'

const samples = { A: '音箱摔坏了，想换货。', B: '订单 AX9876，请退款。' }

export function selection(env: NodeJS.ProcessEnv) {
  const id = env.AI_PUBLIC_SAMPLE
  if ((id !== 'A' && id !== 'B') || env.AI_SEND_SAMPLE !== 'YES') return null
  const { AI_CLOUD_BASE_URL, AI_CLOUD_MODEL, AI_CLOUD_KEY } = env
  if (!AI_CLOUD_BASE_URL || !AI_CLOUD_MODEL || !AI_CLOUD_KEY) throw Error('选修需要单独配置服务和凭据。')
  const url = new URL(AI_CLOUD_BASE_URL)
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw Error('选修只接受不含凭据、查询或片段的 HTTPS 地址。')
  }
  return { input: samples[id], endpoint: {
    url: url.href.replace(/\/+$/, ''), model: AI_CLOUD_MODEL, key: AI_CLOUD_KEY,
  } }
}

export default async function run() {
  const choice = selection(process.env)
  if (!choice) {
    console.log('未外发。公开候选样本如下，手动配置请参阅 labs/shared/README.md。')
    console.table(samples)
    return
  }
  const messages = extractMessages(choice.input)
  const local = await stream(messages)
  if (local.status !== 'complete') throw Error('本机对照未完成。没有发送云端请求。')
  const cloud = await streamAt(choice.endpoint, messages, {})
  console.table([local, cloud])
  await save('2.15', { messages, local, cloud })
}
