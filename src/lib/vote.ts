export const labels = ['换货', '退款'] as const
export type Ticket = { text: string; label: string }
export const tickets: Ticket[] = [
  { text: '我想换一台', label: '换货' },
  { text: '我要退款', label: '退款' },
  { text: '我不想换了，直接退款。', label: '退款' },
  { text: '能不能把钱退给我', label: '退款' },
  { text: '给我重新发一个新的', label: '换货' },
  { text: '我不想退款了，直接换一个。', label: '换货' },
]
export const training: Ticket[] = [
  { text: '音箱坏了，想换一台', label: '换货' },
  { text: '我要申请退款', label: '退款' },
  { text: '不想换同款了，麻烦退款', label: '退款' },
  { text: '不想换新机了，能退款吗', label: '退款' },
  { text: '我不想退款，能换一台吗', label: '换货' },
  { text: '不想退款了，帮我换一个', label: '换货' },
  { text: '我不需要退款，换货就行', label: '换货' },
]
export const fields = ['换', '退款', '不', '不想换', '不想退款']
export const bits = (text: string, features: string[]) => features.map((w) => Number(text.includes(w)))
export function match(text: string, rules: Ticket[]) {
  const index = rules.findIndex((r) => r.text.trim() && text.includes(r.text))
  return { index, label: rules[index]?.label ?? '人工处理' }
}
export function predict(text: string, samples: Ticket[], features: string[]) {
  const vector = (s: string) => bits(s, features).join(', ')
  const group = samples.filter((t) => vector(t.text) === vector(text))
  const counts = labels.map((l) => group.filter((t) => t.label === l).length)
  const reason = !features.length
    ? '未选择特征'
    : !group.length
      ? '没有匹配的组'
      : counts[0] === counts[1]
        ? '两类票数相同'
        : ''
  return {
    vector: vector(text),
    counts,
    group,
    reason,
    label: reason ? '人工处理' : labels[Number(counts[0] < counts[1])],
    groups: new Set(samples.map((t) => vector(t.text))).size,
  }
}
