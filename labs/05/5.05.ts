import { questions } from '../04/data.ts'
import { lookup, openIndex, save, sources } from '../04/store.ts'
import { queryVector } from '../04/bge.ts'
import { freeAnswer, key } from './pipeline.ts'

export default async function run() {
  const db = openIndex()
  try {
    const question = questions[0]
    const q = await queryVector(question.text)
    const hits = lookup(db, 'A', q, 3)
    const pool = sources(db, 'A')
    const context = hits.map((hit) => pool.find((d) => d.id === hit.id)!)
    console.log('SQLite 取回', hits, '送入模型', context.map(key))
    const result = await freeAnswer(question.text, context, 'A')
    console.log(result.messages, result.answer.text)
    save('5.05', { question, hits, context, ...result })
  } finally {
    db.close()
  }
}
