import { readFile } from 'node:fs/promises'
import { save } from '../shared/report.ts'
import { collect, rates } from './batch.ts'
import { cases } from './orders.ts'

async function previous(): Promise<Awaited<ReturnType<typeof collect>> & { recordedAt?: string }> {
  try {
    return JSON.parse(await readFile('runs/2.10.json', 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    console.log('没有 2.10 报告，先运行一次双模型提取。')
    return collect()
  }
}

export default async function run() {
  const report = await previous()
  const metrics = report.services.map(({ model }) => {
    const group = report.rows.filter(row => row.model === model)
    if (group.length !== cases.length || group.some((r, i) =>
      r.input !== cases[i].input || JSON.stringify(r.expected) !== JSON.stringify(cases[i].expected))) {
      throw Error('样本与现有报告不一致，请重跑 pnpm lab 2.10。')
    }
    return { model, first: rates(group, 'first'), final: rates(group, 'final') }
  })
  console.dir(metrics, { depth: null })
  await save('2.11', { source: 'runs/2.10.json', sampleDate: report.recordedAt, metrics, note: report.note })
}
