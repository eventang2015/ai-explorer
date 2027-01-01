import { session, invoke } from './mcp.ts'
import { questions } from '../04/data.ts'
import { unknown } from '../05/pipeline.ts'
import { save } from '../shared/report.ts'
export default async function run() {
  const rows = await session(async (client) => {
    const evidence = []
    for (const question of [questions[0], unknown[0]]) {
      const answer = await invoke(client, 'policy', { question: question.text })
      if (answer.error) throw Error(answer.error)
      evidence.push({
        question,
        answer,
        pass: question.refs.length
          ? answer.state === 'answered' &&
            answer.sources.length === question.refs.length &&
            question.refs.every((ref) =>
              answer.sources.some((s: string) => s.split('/')[1].split('@')[0] === ref),
            )
          : answer.state === 'refusal',
      })
    }
    return evidence
  })
  console.dir(rows, { depth: null })
  await save('6.13', { rows })
}
