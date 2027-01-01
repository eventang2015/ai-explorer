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

export function retrieve(index: number, current: boolean, expand: boolean) {
  const query = questions[index]
  const terms = expand && index === 1 ? [...query.terms, '破损'] : query.terms
  const rows = clauses.map((clause) => {
    const filtered = current && !clause.active
    const hits = filtered ? [] : terms.filter((term) => clause.text.includes(term))
    return { ...clause, hits, filtered }
  })
  const top = rows.filter((row) => row.hits.length).sort((a, b) => b.hits.length - a.hits.length)[0]
  if (!top)
    return {
      terms,
      rows,
      source: '',
      answer: '没查到可用条款，先请店员核实。',
      note: '现行条款里写的是「破损」。试着补一个近义词，看看能否找回它。',
    }
  const answer = top.photos
    ? (index === 1 ? '如果要换货，' : '') + '请拍' + top.photos + '。'
    : '退货入库后按原支付渠道退款。条款没有写到账日期，需要另查退款进度。'
  const note = !top.active
    ? '选中了旧版，漏掉了外箱面单。勾选「只查生效条款」，再对照出处。'
    : index === 2
      ? '找到了退款条款，只能证明钱退到哪里。引用正确也可能答不全问题。'
      : index === 1
        ? '补词找回了现行制度。这里手写了一条对应关系，没用向量模型。换成「没声音」就未必适用。'
        : '现行条款只有两处命中，却能给出完整清单。再试「换个说法」，看看只按原词查会漏掉什么。'
  return { terms, rows, source: top.id, answer, note }
}
