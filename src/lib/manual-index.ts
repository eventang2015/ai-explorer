export const policyText = [
  '到货破损，换货须拍机身破损处',
  '和外箱面单。',
  '退货入库后按原支付渠道退款。',
]
export function indexOfPolicy(cut: number) {
  const chunks = [policyText.slice(0, cut).join(''), policyText.slice(cut).join('')]
  return chunks.map((text, i) => ({
    text,
    id: '手册第 ' + (i + 1) + ' 段',
    vector: [+text.includes('破损'), +text.includes('退款')],
  }))
}
export function findPassage(cut: number, topic: number, includeNeighbor: boolean) {
  const rows = indexOfPolicy(cut)
  const query = topic === 0 ? [1, 0] : [0, 1]
  const ranked = rows.map((row) => ({
    ...row,
    score: query.reduce((sum, v, i) => sum + v * row.vector[i], 0),
  }))
  const top = ranked[1].score > ranked[0].score ? 1 : 0
  const context = includeNeighbor ? rows.map((r) => r.text).join('') : rows[top].text
  const answer =
    topic === 1
      ? '按原支付渠道退款，到账时间未说明。'
      : context.includes('外箱面单')
        ? '请拍机身破损处和外箱面单。'
        : '能看到机身破损处，后文不完整，请核查。'
  return {
    query,
    ranked,
    context,
    answer,
    top,
    source: includeNeighbor ? '手册第 1、2 段' : rows[top].id,
  }
}
