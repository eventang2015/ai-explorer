// Only the message fields are simulated. The project's installed SDK schemas check the examples in tests.
const clientInfo = { name: 'demo-desk', version: '1.0.0' }
const serverInfo = { name: 'demo-store', version: '1.0.0' }
const protocolVersion = '2025-06-18'
const tool = {
  name: 'lookupOrder',
  description: '按订单号查询签收状态',
  inputSchema: {
    type: 'object',
    properties: { orderId: { type: 'string' } },
    required: ['orderId'],
  },
}
export const messages = [
  [
    '客户端 → 服务端',
    '协商版本',
    'initialize',
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion, clientInfo, capabilities: {} },
    },
  ],
  [
    '服务端 → 客户端',
    '同意版本，声明支持工具',
    '回应 #1',
    { jsonrpc: '2.0', id: 1, result: { protocolVersion, serverInfo, capabilities: { tools: {} } } },
  ],
  [
    '客户端 → 服务端',
    '客户程序已准备好，无需回复',
    'notifications/initialized',
    { jsonrpc: '2.0', method: 'notifications/initialized' },
  ],
  [
    '客户端 → 服务端',
    '有什么工具？',
    'tools/list',
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
  ],
  [
    '服务端 → 客户端',
    '提供查订单工具，需要填写订单号',
    '回应 #2',
    { jsonrpc: '2.0', id: 2, result: { tools: [tool] } },
  ],
  [
    '客户端 → 服务端',
    '请查 AX1234，等待服务端执行',
    'tools/call',
    {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: tool.name, arguments: { orderId: 'AX1234' } },
    },
  ],
  [
    '服务端 → 客户端',
    '工具回执 · AX1234 S10 已签收',
    '回应 #3',
    {
      jsonrpc: '2.0',
      id: 3,
      result: { content: [{ type: 'text', text: 'AX1234 S10 已签收，暂无换货申请' }] },
    },
  ],
] as const
