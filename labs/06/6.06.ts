import { registry, query } from './registry.ts'
export default async function run() {
  for (const shop of ['A', 'B'])
    for (const id of ['AX1234', 'AX0000', 'AX9909']) {
      console.log(shop, id, await registry(shop).perform(query('order', id)))
    }
}
