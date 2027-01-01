import { words, names, word, detail } from '../data/guide'
export const GET = () =>
  new Response(
    JSON.stringify(
      words.map((w) => ({
        title: w.name,
        en: w.en,
        names: names(w.id),
        brief: w.brief,
        steps: w.steps,
        path: detail(w.id),
        related: w.refs.slice(0, 2).map((id) => ({ path: detail(id), name: word(id).name })),
      })),
    ),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  )
