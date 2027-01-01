import { questions, asOf } from '../04/data.ts'
import { openIndex, save, sources } from '../04/store.ts'
import { evaluate, modes, summarize, gap, floor } from './evaluate.ts'
import { maxTokens, unknown } from './pipeline.ts'

// 留出一组未参与阈值选择的问法。独立出表，不并入原来的 30 道题。
const heldOut = [
  ['相机C64运输破损申请换货时，要拍哪些位置？', 'C64-P'],
  ['显示器D27退货入库后钱是退到哪儿？', 'D27-R'],
  ['键盘K31保修何时起算，持续几个月？', 'K31-W'],
  ['电扇F06不会摇头，交给售后的材料是什么？', 'F06-D'],
  ['如果耳机H20没拆封也没有破损，如何换新？', 'H20-N'],
  ['手表W08因运输问题碎了，换货怎么拍照，谁付邮费？', 'W08-P', 'W08-F'],
  ['相机C64延长保修收费多少？'],
  ['音箱S10退货可以预约上门取件吗？'],
].map(([text, ...refs], i) => ({ id: 'H' + (i + 1), text, refs }))

export default async function run() {
  const holdout = process.env.RAG_HOLDOUT === '1'
  const compact = process.env.RAG_BASELINE !== '1'
  const constrained = compact && process.env.RAG_FREE !== '1'
  const db = openIndex()
  try {
    const rows: Awaited<ReturnType<typeof evaluate>>[] = []
    for (const q of holdout ? heldOut : [...questions, ...unknown]) {
      const result = await evaluate(db, q, undefined, compact, constrained)
      rows.push(result)
      console.log(
        q.id,
        result.groups.map((g) => g.mode + ' ' + g.response.text.trim()),
      )
    }
    rows.push(
      await evaluate(db, { ...questions[0], id: 'DENY-A' }, { identity: 'A', requested: 'B' }),
    )
    rows.push(
      await evaluate(db, { ...questions[0], id: 'DENY-B' }, { identity: 'B', requested: 'A' }),
    )
    const summary = modes.map((m) => summarize(rows, m))
    const failures = rows.flatMap((r) =>
      r.groups
        .filter((g) => g.mode === 'automatic' && g.failure)
        .map((g) => ({
          id: r.question.id,
          failure: g.failure,
          missed: g.check.missed,
          raw: g.response.text,
        })),
    )
    console.table(summary)
    console.table(failures)
    save(
      (constrained ? '5.15-constrained' : compact ? '5.15' : '5.15-baseline') +
        (holdout ? '-holdout' : ''),
      {
        holdout,
        compact,
        constrained,
        floor,
        gap,
        asOf,
        maxTokens,
        temperature: 0,
        catalog: sources(db, 'A'),
        summary,
        failures,
        rows,
      },
    )
  } finally {
    db.close()
  }
}
