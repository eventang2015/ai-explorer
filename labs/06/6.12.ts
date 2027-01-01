import { session, invoke } from './mcp.ts'
import { query, registry } from './registry.ts'
import assert from 'node:assert/strict'
export default async function run() {
  await session(async (client) => {
    const listing = await client.listTools()
    assert.ok(listing.tools.some((t) => t.name === 'order'))
    const direct = await registry('A').perform(query('order'))
    const remote = await invoke(client, 'order', { orderId: 'AX1234' })
    assert.deepEqual(remote, direct)
    console.log({ direct, remote })
  })
}
