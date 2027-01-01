import { cosine, dot, norm } from './vector.ts'
export default async function run() {
  const a = [3, 4]
  for (const b of [[6, 8], [-4, 3], [-3, -4], [0, 0], [1]]) {
    try {
      console.log({ a, b, dot: dot(a, b), length: norm(b), cosine: cosine(a, b) })
    } catch (error) {
      console.log({ a, b, error: (error as Error).message })
    }
  }
}
