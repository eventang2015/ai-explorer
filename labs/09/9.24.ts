import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { strict as assert } from 'node:assert'
import { save } from '../shared/report.ts'
import { orderSchema, readOrder } from '../06/registry.ts'
export default async function run() {
  const server = new McpServer({ name: 'desk', version: '1.0.0' })
  const client = new Client({ name: 'student', version: '1.0.0' })
  const [a, b] = InMemoryTransport.createLinkedPair()
  let allowed = true,
    calls = 0
  server.registerTool('help', { description: '查看说明' }, async () => ({
    content: [{ type: 'text', text: '请先查订单' }],
  }))
  try {
    await server.connect(a)
    await client.connect(b)
    const list = async () => (await client.listTools()).tools.map((t) => t.name)
    const before = await list()
    const registration = server.registerTool(
      'shipping',
      { inputSchema: orderSchema.shape },
      async ({ orderId }) => {
        if (!allowed) return { isError: true, content: [{ type: 'text', text: '权限已变更' }] }
        calls++
        return { content: [{ type: 'text', text: JSON.stringify(readOrder('shipping', orderId, 'A')) }] }
      },
    )
    const cached = await list(),
      call = { name: cached.find((t) => t === 'shipping')!, arguments: { orderId: 'AX1234' } }
    const success = await client.callTool(call)
    allowed = false
    const revoked = await client.callTool(call)
    registration.remove()
    const after = await list()
    assert.ok(!success.isError && revoked.isError && calls === 1 && !after.includes('shipping'))
    const result = { before, cached, success, revoked, calls, after }
    console.dir(result, { depth: null })
    await save('9.24', result)
  } finally {
    await Promise.allSettled([client.close(), server.close()])
  }
}
