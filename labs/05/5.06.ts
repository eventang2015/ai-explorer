import { chat } from '../shared/model.ts'
import { questions } from '../04/data.ts'
import { openIndex, save } from '../04/store.ts'
import { freeAnswer, retrieve } from './pipeline.ts'

export default async function run() {
  const question = questions[0]
  const route = await chat(
    [
      { role: 'system', content: '选择用户咨询类型。只输出换货、退款或其他。' },
      { role: 'user', content: question.text },
    ],
    { size: 'small', maxTokens: 12 },
  )
  const label = route.text.trim()
  // 售后两个意图都查库，不允许分类模型执行换货或退款。
  if (route.finish !== 'stop' || !['换货', '退款'].includes(label)) {
    console.log('分流不确定，转人工', route)
    save('5.06', { question, route, manual: true })
    return
  }
  const db = openIndex()
  try {
    const trace = await retrieve(db, question.text)
    const result = await freeAnswer(question.text, trace.context, 'A')
    console.log(route, trace.model, trace.reranker, trace.ranked, result.answer)
    save('5.06', { question, route, trace, ...result })
  } finally {
    db.close()
  }
}
