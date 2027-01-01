import { save } from '../shared/report.ts'
import { account, History } from './store.ts'

export async function raceDemo() {
  const db = new History()
  const completion: number[] = []
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  async function change(turn: number, channel: string, ready: Promise<void>) {
    const { version } = db.preference(account.user)
    db.add(account, turn, 'user', '确认改为' + channel, 'preference')
    await ready // 模拟异步调用。两个请求读到同一个初始版本。
    const accepted = db.confirm(account.user, channel, version, true)
    db.add(account, turn, 'assistant', accepted ? '设置成功' : '版本过期，请刷新', 'preference')
    completion.push(turn)
    return { turn, channel, expectedVersion: version, accepted }
  }
  try {
    const first = change(1, '短信', gate)
    const second = await change(2, '邮件', Promise.resolve())
    release()
    const late = await first
    return { completion, second, late, history: db.history(account, 2, true), final: db.preference(account.user) }
  } finally {
    db.close()
  }
}

export default async function run() {
  const record = await raceDemo()
  console.log(record)
  await save('3.14', { ...record, note: '人为控制 Promise 返回顺序，使用真实 SQLite 事务。这里只验证同一进程内的迟到写入。' })
}
