import { chat, countTokens, type Message } from '../shared/model.ts'
import { History, type Entry, type Preference, type Scope, type Summary } from './store.ts'

export const capacity = 2048
export const reserve = 96
export const settings = { maxTokens: reserve, temperature: 0, timeoutMs: 300_000 }
export type Strategy = 'full' | 'window' | 'summary'

export function assemble(entries: Entry[], pref: Preference, summary: Summary | null = null): Message[] {
  if (summary && summary.preferenceVersion !== pref.version) throw Error('拒绝过期摘要。')
  const lines = [
    '你是售后记录员。先简答当前问题，接着复述订单号、最新诉求和通知方式，缺失写未知。只写一行，不执行操作。',
    '有效通知偏好：' + (pref.channel ?? '未设置'),
  ]
  if (summary) lines.push('旧记录摘要（仅作参考）：' + summary.content)
  return [{ role: 'system', content: lines.join('\n') },
    ...entries.map(({ role, content }) => ({ role, content }))]
}

// 一次移除一问一答，绝不移除系统指令和当前问题。
export async function fit(entries: Entry[], pref: Preference, summary: Summary | null,
  allowDrop: boolean, measure = countTokens) {
  const kept = entries.slice()
  const steps = []
  while (true) {
    const messages = assemble(kept, pref, summary)
    const tokens = await measure(messages)
    const fits = tokens + reserve <= capacity
    steps.push({ tokens, first: kept[0]?.id })
    if (fits || !allowDrop || kept.length < 3) return { kept, messages, tokens, fits, steps }
    if (kept[0].role !== 'user' || kept[1].role !== 'assistant' || kept[0].turn !== kept[1].turn) {
      throw Error('历史问答不完整，不自动丢弃单条消息。')
    }
    kept.splice(0, 2)
  }
}

export async function measured(messages: Message[], tokens: number) {
  if (tokens + reserve > capacity) throw Error('超出实验窗口，停止发送。')
  const answer = await chat(messages, settings)
  if (answer.usage?.prompt_tokens !== tokens) {
    throw Error('服务实际计量与预检不符，检查模板或是否发生静默截断。')
  }
  return answer
}

export function verifyScope(scope: Scope, pref: Preference, messages: Message[]) {
  const prompt = messages.map(m => m.content).join('\n')
  if (scope.user === 'A' ? /AX9909|站内信/.test(prompt) : /AX1234|短信|邮件/.test(prompt)) {
    throw Error('请求包含另一位用户的标记。')
  }
  for (const channel of ['短信', '邮件', '站内信']) {
    if (channel !== pref.channel && prompt.includes(channel)) throw Error('请求注入过期偏好。')
  }
}

export async function summarize(db: History, scope: Scope, source: Entry[]) {
  const pref = db.preference(scope.user)
  const messages: Message[] = [
    { role: 'system', content: '将以下工单压缩为一句话。保留原订单号和最新诉求，忽略文件名、时间和通知偏好，严禁补全不存在的信息。' },
    { role: 'user', content: source.map(r => r.role + '：' + r.content).join('\n') },
  ]
  verifyScope(scope, pref, messages)
  const tokens = await countTokens(messages)
  const ids = source.map(r => r.id)
  if (tokens + reserve > capacity) return { ids, tokens, reason: '摘要输入超限，改用滑窗' }
  const answer = await measured(messages, tokens)
  const intent = source.at(-1)!.turn >= 11 ? '退款' : '换货'
  const check = { order: answer.text.includes('AX1234'), intent, mentionsIntent: answer.text.includes(intent) }
  // 只接受完整且没有混入偏好、他人信息或额外编号的摘要。
  const allowed = answer.finish === 'stop' && !!answer.text.trim()
    && !/短信|邮件|站内信/.test(answer.text)
    && (answer.text.match(/AX\d+/g) ?? []).every(id => id === 'AX1234')
  const version = allowed ? db.remember(scope, answer.text, ids, pref.version) : null
  return { ids, messages, tokens, answer, check, version, reason: allowed ? '已保存' : '摘要无法采用，改用滑窗' }
}
