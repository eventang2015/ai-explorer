import { openIndex, save } from '../04/store.ts'
import { retrieve } from './pipeline.ts'

// 只替换可确定的代词，商品和分店取自可信工单。保留用户原来的否定词。
export function expand(text: string, product: string) {
  if (!product || !text.startsWith('它')) return text
  return text.replace(/^它/, product)
}
export default async function run() {
  const db = openIndex()
  try {
    const history = { shop: 'A', product: '音箱S10', event: '到货时', intent: '换货照片' } as const
    const rows = []
    for (const text of ['它摔坏了', '它没摔坏']) {
      const rewritten =
        expand(text, history.product) +
        '，' +
        history.event +
        '的' +
        history.intent +
        '有什么要求？'
      const before = await retrieve(db, text)
      const after = await retrieve(db, rewritten)
      const ref = text.includes('没') ? 'S10-N' : 'S10-P'
      const rank = (r: typeof before) => r.ranked.findIndex((h) => h.id === ref) + 1 || null
      const checks = {
        sameShop: before.shop === after.shop && before.shop === history.shop,
        sameProduct: rewritten.includes(history.product),
        samePolarity: rewritten.includes('没') === text.includes('没'),
      }
      console.log({ text, rewritten, checks, before: rank(before), after: rank(after) })
      rows.push({ text, rewritten, checks, ref, before, after })
    }
    save('5.09', { history, rows })
  } finally {
    db.close()
  }
}
