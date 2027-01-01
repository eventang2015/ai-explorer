import { comparison } from './compare.ts'
import { readCorpus, save } from './store.ts'
import { questions } from './data.ts'
export default async function run() {
  const trace = await comparison(readCorpus())(questions[0], false)
  console.log(trace.question, trace.stepsMs)
  console.table(trace.methods.hybrid.hits)
  save('4.14', trace)
}
