import { stream } from '../shared/stream.ts'
import { save } from '../shared/report.ts'
import { messages } from './2.05.ts'

export default async function run() {
  const controller = new AbortController()
  const parts: string[] = []
  const result = await stream(messages, {
    signal: controller.signal,
    onText(part) {
      parts.push(part)
      if (part.trim()) controller.abort()
    },
  })
  console.log(result)
  await save('2.07', { messages, parts, result, note: '读取器已释放并不证明服务端已停止计算。' })
  if (result.status !== 'cancelled' || !result.text.trim() || !result.released || result.done) {
    throw Error('没有观察到带正文的客户端取消。')
  }
}
