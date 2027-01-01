import { byScore, unit, type Hit } from './vector.ts'

export const model = 'bge-small-zh-v1.5'
export const reranker = 'bge-reranker-base'
export const prefix = '为这个句子生成表示以用于检索相关文章：'
export const dimension = 512

async function request(port: string, route: string, data: object) {
  if (!/^\d{1,5}$/.test(port)) throw new Error('请填本地模型端口号')
  const url = 'http://127.0.0.1:' + port + route
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(data),
    redirect: 'error',
    signal: AbortSignal.timeout(120_000),
  }).catch((error) => {
    throw new Error('请检查本机 BGE 服务 ' + url, { cause: error })
  })
  if (!response.ok) throw new Error(url + ' 返回 ' + response.status + '，检查服务和上下文长度')
  return response.json()
}

function checkOrder<T extends { index: number }>(rows: T[], n: number) {
  if (!Array.isArray(rows) || rows.length !== n) throw new Error('模型返回数量错误')
  rows = [...rows].sort((a, b) => a.index - b.index)
  if (rows.some((r, i) => r.index !== i)) throw new Error('模型返回下标重复或越界')
  return rows
}
export function decode(rows: { index: number; embedding: number[] }[], n: number) {
  return checkOrder(rows, n).map(({ embedding }) => {
    if (!Array.isArray(embedding) || embedding.length !== dimension) throw new Error('预期 512 维')
    return unit(embedding).map(Math.fround)
  })
}
export async function embed(texts: string[]) {
  if (!texts.length || texts.some((t) => !t.trim())) throw new Error('待编码文本不能为空')
  const vectors: number[][] = []
  for (let i = 0; i < texts.length; i += 8) {
    const input = texts.slice(i, i + 8)
    const result = await request(process.env.BGE_PORT ?? '18082', '/v1/embeddings', {
      model,
      input,
    })
    if (result.model !== model) throw new Error('请检查 BGE 编码模型别名')
    vectors.push(...decode(result.data, input.length))
  }
  return vectors
}
export async function queryVector(text: string) {
  if (!text.trim()) throw new Error('问题不能为空')
  return (await embed([prefix + text]))[0]
}

export function mapRanks(rows: { index: number; relevance_score: number }[], ids: string[]): Hit[] {
  return checkOrder(rows, ids.length)
    .map(({ index, relevance_score: score }) => {
      if (!Number.isFinite(score)) throw new Error('重排分数无效')
      return { id: ids[index], score }
    })
    .sort(byScore)
}
export async function rerank(query: string, candidates: { id: string; text: string }[]) {
  if (!query.trim() || !candidates.length) throw new Error('重排需要问题和候选')
  const documents = candidates.map((d) => d.text)
  const result = await request(process.env.RERANK_PORT ?? '18083', '/rerank', {
    model: reranker,
    query,
    documents,
    top_n: documents.length,
  })
  if (result.model !== reranker) throw new Error('请检查 BGE 重排模型别名')
  return mapRanks(
    result.results,
    candidates.map((d) => d.id),
  )
}
