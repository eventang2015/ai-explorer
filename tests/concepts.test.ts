import { test } from 'node:test'
import assert from 'node:assert/strict'
import catalog from '../src/data/catalog.json' with { type: 'json' }
import { concepts, neighbors, byId } from '../src/data/concepts.ts'
test('每个术语指向实有课程，先修关系能反向追溯且没有循环', () => {
  const order = catalog.map((c) => c.id)
  assert.equal(concepts.length, byId.size)
  assert.equal(new Set(concepts.map((c) => c[0][0])).size, 9)
  for (const [id, name, english, definition, inputs] of concepts) {
    assert.ok(order.includes(id) && name && english && definition.length > 20, id)
    assert.equal(new Set(inputs).size, inputs.length)
    for (const key of inputs) {
      assert.ok(byId.has(key) && order.indexOf(key) < order.indexOf(id), id)
      assert.ok(neighbors(key).after.some((c) => c[0] === id))
    }
  }
  assert.deepEqual(
    neighbors('5.01').before.map((c) => c[0]),
    ['3.01', '4.03'],
  )
})
