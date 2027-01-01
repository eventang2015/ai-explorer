import { choose, grammar } from './constrained.ts'
import type { DatabaseSync } from 'node:sqlite'
import { chat, type Message } from '../shared/model.ts'
import { asOf, type Policy, type Shop } from '../04/data.ts'
import { queryVector, model, reranker } from '../04/bge.ts'
import { buildLexical, depth, fuse, reorder } from '../04/search.ts'
import { lookup, sources } from '../04/store.ts'

export type Scope = { identity: Shop; requested: Shop }
export const main: Scope = { identity: 'A', requested: 'A' }
export function allowed(scope: Scope) {
  return (scope.identity === 'A' || scope.identity === 'B') && scope.identity === scope.requested
}
export function live(d: Policy, shop: Shop) {
  return d.shop === shop && !d.deleted && d.since <= asOf && (!d.until || d.until > asOf)
}
export function key(d: Policy) {
  return d.shop + '/' + d.id + '@' + d.version
}

export async function retrieve(db: DatabaseSync, text: string, scope: Scope = main) {
  if (!allowed(scope)) throw new Error('未授权，禁止取证')
  const shop = scope.identity
  const start = performance.now()
  const q = await queryVector(text)
  const t1 = performance.now()
  const vector = lookup(db, shop, q, depth)
  const pool = sources(db, shop)
  const bm25 = buildLexical(pool)(text)
  const fused = fuse(bm25, vector)
  const t2 = performance.now()
  const ranked = fused.length ? await reorder(text, fused, pool) : []
  const context = ranked.slice(0, 5).map((h) => pool.find((d) => d.id === h.id)!)
  return {
    shop,
    model,
    reranker,
    dimensions: q.length,
    asOf,
    vector,
    bm25,
    fused,
    ranked,
    context,
    ms: { encode: t1 - start, search: t2 - t1, rerank: performance.now() - t2 },
  }
}

export const maxTokens = 96
export function prompt(text: string, context: Policy[], shop: Shop, compact = false): Message[] {
  if (context.some((d) => !live(d, shop))) throw new Error('上下文含无效条款')
  if (compact) {
    const lines = context.map((d, i) => i + 1 + '：' + d.text)
    return [
      {
        role: 'system',
        content:
          '阅读材料，选择能直接回答用户问题的全部条目。只输出编号，多个编号用逗号隔开。没有材料或无法回答时只输出0。',
      },
      { role: 'user', content: '材料：\n' + lines.join('\n') + '\n问题：' + text },
    ]
  }
  const lines = context.map((d, i) => '[' + (i + 1) + '] ' + d.text)
  return [
    {
      role: 'system',
      content:
        '你是资料摘录助手。找出直接回答问题的条款。只输出最相关的条款序号，例如 2。需要两条时用逗号分隔，例如 1,3。如果资料没有给出答案，只输出 0。禁止解释。',
    },
    {
      role: 'user',
      content: '资料\n' + (lines.join('\n') || '（空）') + '\n问题\n' + text + '\n条款序号',
    },
  ]
}
export async function freeAnswer(text: string, context: Policy[], shop: Shop) {
  const messages = prompt(text, context, shop)
  messages[0].content =
    '根据资料简短回答问题，每个结论附上 [数字] 形式的资料序号，找不到答案就说资料不足。'
  messages[1].content = messages[1].content.replace(/\n条款序号$/, '')
  const answer = await chat(messages, { size: 'large', maxTokens, temperature: 0 })
  return { messages, answer }
}

// 模型只能选择本次输入的序号。正文和版本由服务回填，拒绝自由改写。
export function render(raw: string, context: Policy[], shop: Shop, finish = 'stop') {
  const value = raw.trim().replaceAll('，', ',')
  if (finish === 'stop' && value === '0')
    return { state: 'refusal', answer: '资料不足，无法确认。', citations: [] }
  const invalid = { state: 'invalid', answer: '输出无效，请人工核对。', citations: [] }
  if (finish !== 'stop' || !/^\d+(?:,\s*\d+)*$/.test(value)) return invalid
  const selection = value.split(',').map((x) => Number(x))
  if (new Set(selection).size !== selection.length) return invalid
  const citations = selection.map((i) => context[i - 1])
  if (citations.some((d) => !d || !live(d, shop))) return invalid
  return {
    state: 'answered',
    answer: citations.map((d) => d.text + ' [' + key(d) + ']').join('\n'),
    citations,
  }
}
export async function extract(
  text: string,
  context: Policy[],
  shop: Shop,
  compact = false,
  constrained = false,
) {
  const messages = prompt(text, context, shop, compact)
  const response = constrained
    ? await choose(messages, context.length, maxTokens)
    : await chat(messages, { size: 'large', temperature: 0, maxTokens })
  return {
    messages,
    response,
    grammar: constrained ? grammar(context.length) : null,
    ...render(response.text, context, shop, response.finish),
  }
}

export const unknown = [
  '音箱S10退货退款具体哪天到账？',
  '耳机H20返修预计几点送达？',
  '键盘K31换货可以用哪家快递？',
  '投影仪P81售后客服电话是多少？',
  '台灯L40售后柜台周末几点关门？',
].map((text, i) => ({ id: 'U' + (i + 1), text, refs: [] as string[] }))
