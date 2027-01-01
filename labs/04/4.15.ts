import { comparison } from './compare.ts'
import { readCorpus, save } from './store.ts'
import { questions } from './data.ts'
export default async function run() {
  const trace = await comparison(readCorpus())(questions[0])
  console.log(trace.question, trace.stepsMs)
  console.table(trace.methods.ranked!.hits)
  save('4.15', trace)
}
