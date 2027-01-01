import { session, invoke } from './mcp.ts'
export default async function run() {
  await session(async (client) => {
    console.dir(await client.listTools(), { depth: null })
    console.log('缺字段', await invoke(client, 'order', {}))
    console.log('合法', await invoke(client, 'order', { orderId: 'AX1234' }))
  })
}
