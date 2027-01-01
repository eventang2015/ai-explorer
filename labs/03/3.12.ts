import { save } from '../shared/report.ts'
import { memoryDemo } from './memory.ts'

export default async function run() {
  const { warm, cacheAfterDelete, deleted, fresh, note } = memoryDemo()
  console.log('缓存中的旧摘要', warm.summary, '删除后缓存条数', cacheAfterDelete,
    '原会话', deleted.messages, '新会话', fresh.messages)
  await save('3.12', { warm, cacheAfterDelete, deleted, fresh, note })
}
