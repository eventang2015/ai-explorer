import { DatabaseSync } from 'node:sqlite'
import type { Message } from '../shared/model.ts'

export type Scope = { user: string, room: string }
export type Entry = Message & { id: number, turn: number }
export type Preference = { version: number, channel: string | null }
export type Summary = { version: number, content: string, source: number[], preferenceVersion: number }
export const account: Scope = { user: 'A', room: '维修' }
export const other: Scope = { user: 'B', room: '维修' }

// 一个会话属于一个用户。同名会话不共享消息，偏好则只按用户索引。
// 这里由调用方传入可信的教学身份，实际应用要从已验证的登录状态取用户。
export class History {
  db: DatabaseSync
  cache = new Map<string, Summary>()

  constructor(path = ':memory:') {
    this.db = new DatabaseSync(path)
    this.db.exec(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS sessions (
        owner TEXT, room TEXT, PRIMARY KEY(owner, room)
      );
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY, owner TEXT, room TEXT, turn INTEGER,
        role TEXT CHECK(role IN ('user', 'assistant')), content TEXT, kind TEXT,
        UNIQUE(owner, room, turn, role),
        FOREIGN KEY(owner, room) REFERENCES sessions(owner, room)
      );
      CREATE TABLE IF NOT EXISTS preferences (
        owner TEXT PRIMARY KEY, version INTEGER, channel TEXT
      );
      CREATE TABLE IF NOT EXISTS summaries (
        version INTEGER PRIMARY KEY, owner TEXT, room TEXT, content TEXT,
        source TEXT, preferenceVersion INTEGER, valid INTEGER
      );
    `)
  }

  add({ user, room }: Scope, turn: number, role: 'user' | 'assistant', content: string,
    kind: 'ticket' | 'preference' = 'ticket') {
    this.db.prepare('INSERT OR IGNORE INTO sessions VALUES(?, ?)').run(user, room)
    return Number(this.db.prepare(`
      INSERT INTO messages(owner,room,turn,role,content,kind) VALUES(?,?,?,?,?,?)
    `).run(user, room, turn, role, content, kind).lastInsertRowid)
  }

  history({ user, room }: Scope, through: number, audit = false) {
    // 通知偏好单独读取。即使过去的设置记录还在审计表中，也不直接发给模型。
    return this.db.prepare(`
      SELECT id, turn, role, content FROM messages
      WHERE owner=? AND room=? AND turn<=? AND (kind='ticket' OR ?=1)
      ORDER BY turn, CASE role WHEN 'user' THEN 0 ELSE 1 END
    `).all(user, room, through, Number(audit)) as Entry[]
  }

  preference(user: string): Preference {
    return this.db.prepare('SELECT version, channel FROM preferences WHERE owner=?').get(user) as Preference
      ?? { version: 0, channel: null }
  }

  confirm(user: string, channel: string | null, expectedVersion: number, confirmed: boolean) {
    if (!confirmed) return false
    this.db.exec('BEGIN IMMEDIATE')
    try {
      if (this.preference(user).version !== expectedVersion) {
        this.db.exec('ROLLBACK')
        return false
      }
      // 撤回后只保留递增版本和空值，防止迟来的旧写入重新生效。
      this.db.prepare('INSERT OR REPLACE INTO preferences VALUES(?,?,?)').run(user, expectedVersion + 1, channel)
      this.db.prepare("UPDATE summaries SET valid=0, content='' WHERE owner=?").run(user)
      this.db.exec('COMMIT')
      this.cache.clear()
      return true
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }

  remember(scope: Scope, content: string, source: number[], preferenceVersion: number) {
    const { user, room } = scope
    if (preferenceVersion !== this.preference(user).version) throw Error('偏好已变化，丢弃迟到的摘要。')
    const records = this.history(scope, Number.MAX_SAFE_INTEGER)
    const allowed = new Set(records.map(row => row.id))
    if (!source.length || source.some(id => !allowed.has(id))) throw Error('摘要来源不属于当前会话。')
    const result = this.db.prepare(`
      INSERT INTO summaries(owner,room,content,source,preferenceVersion,valid) VALUES(?,?,?,?,?,1)
    `).run(user, room, content, JSON.stringify(source), preferenceVersion)
    this.cache.delete(JSON.stringify([user, room]))
    return Number(result.lastInsertRowid)
  }

  summary({ user, room }: Scope): Summary | null {
    const key = JSON.stringify([user, room])
    const version = this.preference(user).version
    const cached = this.cache.get(key)
    if (cached?.preferenceVersion === version) return cached
    const row = this.db.prepare(`
      SELECT version, content, source, preferenceVersion FROM summaries
      WHERE owner=? AND room=? AND preferenceVersion=? AND valid=1 ORDER BY version DESC LIMIT 1
    `).get(user, room, version)
    if (!row) return null
    const summary = { version: Number(row.version), content: String(row.content),
      source: JSON.parse(String(row.source)) as number[], preferenceVersion: version }
    this.cache.set(key, summary)
    return summary
  }

  close() {
    this.cache.clear()
    this.db.close()
  }
}
