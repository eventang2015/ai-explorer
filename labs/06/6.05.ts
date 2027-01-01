import { registry, query, tools } from './registry.ts'
export default async function run() {
  const r = registry('A')
  console.log('允许的工具', Object.keys(tools))
  for (const action of [
    query('missing'),
    { name: 'order', args: {} },
    { name: 'request', args: { orderId: 'AX1234', requestId: 'R0001', action: '撤销' } },
    query('order'),
  ]) {
    console.log(action, await r.perform(action))
  }
  console.log('写入次数', r.count())
}
