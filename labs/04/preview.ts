import { documents, previewQuestions, previewIds } from './data.ts'
import { embed, model, queryVector } from './bge.ts'
import { save } from './store.ts'

const docs = previewIds.map((id) => documents.find((d) => d.id === id)!)
const vectors = await embed(docs.map((d) => d.text))
const queries = []
for (const { text } of previewQuestions) queries.push({ text, vector: await queryVector(text) })
const data = {
  model,
  documents: docs.map(({ id, text }, i) => ({ id, text, vector: vectors[i] })),
  queries,
}
save('preview', data)
