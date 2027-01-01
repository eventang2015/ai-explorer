import { save } from '../shared/report.ts'

type Identity = { user: string, shop: string, allowed: boolean, permission: number }
export class AnswerCache {
  entries = new Map<string, { answer: string, expires: number }>()

  get(identity: Identity, version: number, question: string, now: number, generate: () => string) {
    if (!identity.allowed) return { state: '拒绝', answer: null }
    const { user, shop, permission } = identity
    const key = JSON.stringify([shop, user, permission, version, question])
    const hit = this.entries.get(key)
    if (hit && now < hit.expires) return { state: '命中', answer: hit.answer }
    const answer = generate()
    this.entries.set(key, { answer, expires: now + 60 })
    return { state: hit ? '到期重算' : '首次计算', answer }
  }
}

export function replayCache() {
  const cache = new AnswerCache()
  const identity = { shop: '甲', user: '员工一', permission: 1, allowed: true }
  const read = (time: number, version: number, who: Identity = identity) => {
    const value = cache.get(who, version, '换音箱去哪里？', time,
      () => who.shop === '甲' ? (version === 1 ? '东仓' : '北仓') : '西仓')
    return { time, version, who, ...value }
  }
  return [read(0, 1), read(59, 1), read(60, 1), read(61, 1, { ...identity, allowed: false }),
    read(62, 1, { ...identity, shop: '乙' }), read(63, 2), read(64, 2, { ...identity, permission: 2 })]
}

export default async function run() {
  const rows = replayCache()
  console.table(rows)
  await save('8.10', { rows, note: '内存模拟 Redis 的键与过期语义，时间单位秒。没有连接 Redis。' })
}
