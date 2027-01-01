import { questions } from '../04/data.ts'
import { openIndex, save, sources } from '../04/store.ts'
import { audit } from './evaluate.ts'
import { extract, retrieve } from './pipeline.ts'
export default async function run() {
  const db = openIndex()
  try {
    const q = questions[0]
    const trace = await retrieve(db, q.text)
    const result = await extract(q.text, trace.context, 'A')
    const catalog = sources(db, 'A')
    const check = audit(result.citations, q.refs, trace.context, catalog)
    const real = trace.context[0]
    const invalid = [
      { ...real, version: 0 },
      { ...real, id: 'NONE' },
      { ...real, shop: 'B' as const },
    ].map((d) => audit([d], q.refs, trace.context, catalog))
    console.log(q.text, result.answer, check, invalid)
    console.log('人工复核：引用原句是否同时给出适用条件和所需照片？')
    save('5.10', { q, trace, result, check, invalid })
  } finally {
    db.close()
  }
}
