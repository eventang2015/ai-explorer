import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { tools, registry } from './registry.ts'
export function localServer() {
  const server = new McpServer({ name: 'speaker-service', version: '1.0.0' })
  const reg = registry('A')
  for (const name of ['order', 'policy'] as const) {
    server.registerTool(
      name,
      {
        description: name === 'order' ? '查询本店订单商品' : '查找本店有效售后条款',
        inputSchema: tools[name].shape,
        annotations: { readOnlyHint: true },
      },
      async (args: Record<string, unknown>) => {
        const data = await reg.perform({ name, args })
        return {
          isError: 'error' in data,
          content: [{ type: 'text' as const, text: JSON.stringify(data) }],
        }
      },
    )
  }
  return server
}
export async function session<T>(exercise: (client: Client) => Promise<T>) {
  const server = localServer()
  const client = new Client({ name: 'course', version: '1.0.0' })
  const [a, b] = InMemoryTransport.createLinkedPair()
  try {
    await server.connect(a)
    await client.connect(b)
    return await exercise(client)
  } finally {
    await Promise.allSettled([client.close(), server.close()])
  }
}
export async function invoke(client: Client, name: string, args: Record<string, unknown>) {
  const result = await client.callTool({ name, arguments: args })
  const part = (result.content as { type: string; text: string }[])[0]
  if (part?.type !== 'text') throw Error('缺少文本结果')
  if (result.isError) return { error: part.text }
  return JSON.parse(part.text)
}
