export const fields = ['顾客姓名', '手机号', '订单编号', '商品型号', '照片', '聊天记录', '日志']
export function deliveries(remote: boolean, lookup: boolean, bits: boolean[]) {
  const sent = fields.filter((_, i) => bits[i])
  const warehouse = lookup && bits[2] ? ['订单编号'] : []
  const result = warehouse.length ? '已签收' : '未核实'
  return {
    local: remote ? [] : [...sent, ...(warehouse.length ? ['签收状态'] : [])],
    cloud: remote ? [...sent, ...(warehouse.length ? ['签收状态'] : [])] : [],
    warehouse,
    result,
  }
}
export const errors = [
  '不收录制度',
  '切掉后半句',
  '只取第一段',
  '混入过期版本',
  '没放进上下文',
  '写答复时漏项',
]
export function replay(fault: number) {
  const labels = ['收录', '切分', '索引', '检索排序', '装入上下文', '生成草稿', '逐项核对']
  const source = '机身破损处和外箱面单'
  const current = fault === 0 ? [] : fault === 1 ? ['机身破损处'] : ['机身破损处', '和外箱面单']
  const rows = current.map((text, i) => ({
    text,
    id: '@2.' + (i + 1),
    score: Number(text.includes('破损')),
  }))
  const candidates = fault === 3 ? [{ text: '机身破损处', id: '@1', score: 2 }, ...rows] : rows
  const ranked = candidates.sort((a, b) => b.score - a.score)
  const retrieved = ranked.slice(0, fault === 2 || fault === 3 ? 1 : 2)
  const content = fault === 4 ? '' : retrieved.map((x) => x.text).join('')
  const answer = content
    ? '请拍' + (fault === 5 ? content.split('和')[0] : content)
    : '资料不足，请核查'
  const cited = retrieved.map((r) => r.id).join('、')
  const steps = [
    fault === 0 ? '库里没有制度' : source,
    current.join(' | ') || '空',
    rows.map((x) => x.id + '（破损 ' + x.score + '）').join('、') || '空',
    cited || '无候选',
    content || '空',
    answer,
    answer.includes(source)
      ? '两项都有，版本与原文一致'
      : !content
        ? '无法证明两项要求'
        : cited.includes('@1')
          ? '引用了旧版，缺外箱面单'
          : '缺外箱面单',
  ]
  return { labels, steps, first: [0, 1, 3, 3, 4, 5][fault] ?? -1 }
}
