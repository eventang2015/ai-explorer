import { queryVector } from './bge.ts'
import { readCorpus, save } from './store.ts'
import { scan } from './vector.ts'
import { buildLexical } from './search.ts'

export default async function run() {
  const rows = readCorpus()
  const keyword = buildLexical(rows)
  const pairs = [
    ['同义词', '音箱S10到货破损换货拍什么？', '音箱S10到货摔坏换货拍什么？', 'S10-P', 'S10-P'],
    [
      '否定',
      '音箱S10到货破损，换货要哪些照片？',
      '音箱S10到货未破损，换货要哪些照片？',
      'S10-P',
      'S10-N',
    ],
    ['天数', '音箱S10签收第7天申请破损换货', '音箱S10签收第8天申请破损换货', 'S10-T', 'S10-L'],
    ['型号', '音箱S10到货破损，换货拍什么？', '音箱S11到货破损，换货拍什么？', 'S10-P', 'S11-P'],
  ]
  const report = []
  for (const [change, a, b, refA, refB] of pairs) {
    for (const [text, ref] of [
      [a, refA],
      [b, refB],
    ]) {
      const vector = scan(rows, await queryVector(text), rows.length)
      const bm25 = keyword(text, rows.length)
      report.push({
        change,
        text,
        ref,
        vectorRank: vector.findIndex((d) => d.id === ref) + 1,
        bm25Rank: bm25.findIndex((d) => d.id === ref) + 1 || null,
        vectorFirst: vector[0].id,
        bm25First: bm25[0]?.id,
      })
    }
  }
  console.table(report)
  save('4.13', report)
}
