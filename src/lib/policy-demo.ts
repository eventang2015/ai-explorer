// 只在本店 S10 的虚构制度里检索。生效标记由目录提供，不能靠词频猜测。
import { photos, refund } from './store-terms.ts'
const clauses = [
  { id: 'S10-P@1', active: false, text: '到货就坏了，换货拍机身破损处。', photos: '机身破损处' },
  {
    id: photos.id,
    active: true,
    text: '到货破损，换货' + photos.fact,
    photos: '机身破损处和外箱面单',
  },
  { id: refund.id, active: true, text: refund.fact, photos: '' },
]
export const questions = [
  {
    label: '换货拍照',
    text: 'S10 到货就坏了，换货要拍哪里？',
    terms: ['到货就坏了', '换货', '拍'],
  },
  { label: '换个说法', text: 'S10 到货就坏了，怎么办？', terms: ['到货就坏了'] },
  { label: '退款日期', text: 'S10 退款哪天到账？', terms: ['退款', '到账'] },
]

export function retrieve(
  index: number,
  current: boolean,
  expand: boolean,
  split = false,
  semantic = false,
  disconnected = false,
) {
  const query = questions[index]
  // 两个手标维度分别表示换货拍照与退款。浏览器计算点积，不调用嵌入模型。
  const vector = [
    [1, 0],
    [0.9, 0.1],
    [0, 1],
  ][index]
  const terms = !semantic && expand && index === 1 ? [...query.terms, '破损'] : query.terms
  const rows = clauses.map((clause, i) => {
    const coords = [
      [0.95, 0],
      [1, 0],
      [0, 1],
    ][i]
    const filtered = disconnected || (current && !clause.active)
    // Keep the same title but only the leading chunk in the retrieval index.
    const cut = split && clause.id === photos.id
    const text = cut ? clause.text.split('和外箱')[0] + '…' : clause.text
    const hits = filtered ? [] : terms.filter((term) => text.includes(term))
    const score = filtered
      ? 0
      : semantic
        ? Math.round((vector[0] * coords[0] + vector[1] * coords[1]) * 100) / 100
        : hits.length
    return {
      ...clause,
      score,
      coords,
      vector,
      text,
      photos: cut ? '机身破损处' : clause.photos,
      hits,
      filtered,
      cut,
    }
  })
  const top = rows.filter((row) => row.score > 0).sort((a, b) => b.score - a.score)[0]
  if (!top)
    return {
      terms,
      rows,
      source: '',
      answer: '没查到可用条款，先请店员核实。',
      note: disconnected
        ? '还没有接入店铺资料。只调整写作要求，无法补出这份制度。连接资料后再试。'
        : '现行条款里写的是「破损」。试着补一个近义词，看看能否找回它。',
    }
  const answer = top.photos
    ? (index === 1 ? '如果要换货，' : '') + '请拍' + top.photos + '。'
    : '退货入库后按原支付渠道退款。条款没有写到账日期，需要另查退款进度。'
  const note = !top.active
    ? '选中了旧版，漏掉了外箱面单。勾选「只查生效条款」，再对照出处。'
    : top.cut
      ? '版本没错，但本次只取到了前半段。切片就是把长文拆成小段来找。试着带上相邻内容，核对清单是否完整。'
      : index === 2
        ? '找到了退款条款，只能证明钱退到哪里。引用正确也可能答不全问题。'
        : semantic
          ? '同义问法也能找到照片条款。这里的坐标由人事先指定，分高只说明相近，仍要检查生效日期和原文。'
          : index === 1
            ? '补词找回了现行制度。这里手写了一条对应关系，没用向量模型。换成「没声音」就未必适用。'
            : '现行条款只有两处命中，却能给出完整清单。再试「换个说法」，看看只按原词查会漏掉什么。'
  return { terms, rows, source: top.id, answer, note }
}
