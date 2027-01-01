import { z } from 'zod'
const orderId = z.string().regex(/^AX\d{4}$/)
export const orderSchema = z.strictObject({ orderId })
export const tools = {
  order: orderSchema,
  shipping: orderSchema,
  refund: orderSchema,
  policy: z.strictObject({ question: z.string().trim().min(2).max(200) }),
  request: z.strictObject({
    orderId,
    action: z.enum(['换货', '退款']),
    requestId: z.string().regex(/^R\d{4}$/),
  }),
}
export type Proposal = { name: string; args: Record<string, unknown> }
export type ReadName = 'order' | 'shipping' | 'refund'
export const history: Record<
  string,
  { shop: string; product: string; shipping: string; refund: string }
> = {
  AX1234: { shop: 'A', product: '音箱S10', shipping: '已签收', refund: '无退款记录' },
  AX9909: { shop: 'B', product: '音箱S11', shipping: '运输中', refund: '已申请' },
}
export const query = (name: string, orderId = 'AX1234'): Proposal => ({ name, args: { orderId } })
export function readOrder(name: ReadName, orderId: string, shop: string) {
  const row = history[orderId]
  if (!row || row.shop !== shop) return { error: '不可用' }
  return { orderId, value: name === 'order' ? row.product : row[name] }
}
export function registry(shop: string) {
  const receipts = new Map<string, string>()
  let approval: string | undefined
  const signature = (p: Proposal) => JSON.stringify([shop, tools.request.parse(p.args)])
  async function perform(p: Proposal) {
    if (!Object.hasOwn(tools, p.name)) return { error: '未知工具' }
    const parsed = tools[p.name as keyof typeof tools].safeParse(p.args)
    if (!parsed.success)
      return { error: '参数不合规', fields: parsed.error.issues.map((x) => x.path.join('.')) }
    if (p.name === 'policy') {
      const { askPolicy } = await import('./policy.ts')
      return askPolicy(tools.policy.parse(p.args).question, shop)
    }
    const { orderId } = orderSchema.parse({ orderId: p.args.orderId })
    if (p.name !== 'request') return readOrder(p.name as ReadName, orderId, shop)
    if (!history[orderId] || history[orderId].shop !== shop) return { error: '不可用' }
    const { requestId } = tools.request.parse(p.args)
    const content = signature(p)
    if (receipts.has(requestId))
      return receipts.get(requestId) === content
        ? { receipt: requestId, replayed: true }
        : { error: '同号冲突' }
    if (approval !== content) return { error: '缺少对应确认' }
    approval = undefined
    receipts.set(requestId, content)
    return { receipt: requestId, replayed: false }
  }
  return {
    perform,
    confirm(p: Proposal) {
      approval = signature(p)
    },
    count: () => receipts.size,
  }
}
