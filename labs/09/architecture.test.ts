import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {runner} from './9.23.ts'
import {findCalls} from './9.46.ts'
import {exercise} from './9.48.ts'
test('重复恢复和拒绝后的确认均无新增',()=>{
 const a=runner(),b=runner()
 assert.equal(a().status,'暂停');assert.equal(a(true).writes,1);assert.equal(a(true).calls,1)
 assert.equal(b(false).writes,0);assert.equal(b(true).calls,0)
})
test('字符串和注释不触发调用',()=>assert.deepEqual(findCalls('const msg="createTicket()" // createTicket()'),[]))
test('修改范围和测试名称固定',async()=>{
 const result=await exercise(1,[{file:'rules.json',mode:'by-request',test:'unknown'}])
 assert.equal(result.history[0].result,'拒绝')
})
