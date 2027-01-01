import { approval, checkWrite } from './workflow.ts'
import { save } from '../shared/report.ts'
import { strict as assert } from 'node:assert'
export default async function run() {
  const roles = new Set(['agent-7'])
  const initial = roles.has('agent-7')
  roles.delete('agent-7')
  const result = checkWrite(approval, true, roles.has('agent-7'))
  assert.equal(result.calls, 0)
  console.log({ initial, ...result })
  await save('7.14', { approval, initial, result })
}
