import { codeBlocks } from './corpus-code.ts'
import { buildLexical } from '../04/search.ts'
import { embed, queryVector, model } from '../04/bge.ts'
import { scan, type Hit } from '../04/vector.ts'
import { report } from './corpus-report.ts'

export default async function run() {
  const blocks = codeBlocks()
  if (!blocks.length) throw new Error('未找到教学函数')
  const vectors = await embed(blocks.map((d) => d.text))
  const entries = blocks.map((d, i) => ({ id: d.id, vector: vectors[i] }))
  const bm25 = buildLexical(blocks)
  const questions = [
    ['重复提交为什么没有新建工单？', 'registry.ts#perform'],
    ['receipts.has(requestId) 如何处理同号冲突？', 'registry.ts#perform'],
    ['为何模型没有唯一订单编号时应当追问？', 'loop.ts#suggest'],
    ['同一个动作一直被提议，循环怎么停下来？', 'loop.ts#loop'],
    ['退款到账时长没有证据怎么办？', 'policy.ts#askPolicy'],
    ['readOrder 从哪儿读商品？', 'registry.ts#readOrder'],
  ]
  const rows = []
  for (const [text, ref] of questions) {
    if (!blocks.some((d) => d.id === ref)) throw new Error('练习文件有变，先重核参考位置 ' + ref)
    const lexical = bm25(text, blocks.length)
    const semantic = scan(entries, await queryVector(text), blocks.length)
    const rank = (hits: Hit[]) => hits.findIndex((h) => h.id === ref) + 1 || null
    rows.push({
      text,
      ref,
      keywordRank: rank(lexical),
      vectorRank: rank(semantic),
      lexical,
      semantic,
    })
  }
  console.table(
    rows.map(({ text, ref, keywordRank, vectorRank }) => ({ text, ref, keywordRank, vectorRank })),
  )
  report('9.47', { model, blocks, rows })
}
