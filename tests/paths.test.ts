import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import catalog from '../src/data/catalog.json' with { type: 'json' }
import { searchIntent } from '../src/lib/search.ts'
import { bridges, versions, principlesLink } from '../src/data/paths.ts'
import { mentioned } from '../src/lib/preparation.ts'

test('网页路线覆盖每个明确提到非网页课的先修，九个项目版本都有实验入口', () => {
  const web = catalog.filter((r) => r.kind === '网页').map((r) => r.id)
  const needs = web.filter((id) =>
    mentioned(readFileSync('src/content/lessons/' + id + '.mdx', 'utf8')).some(
      (pre) => !web.includes(pre),
    ),
  )
  assert.deepEqual(Object.keys(bridges), needs)
  assert.equal(web.length, 70)
  for (const id of web) assert.equal(principlesLink(id), '/learn/' + id + '/?path=principles&steps')
  assert.equal(versions.length, 9)
  versions.forEach(({ id }, i) => {
    assert.ok(web.includes(id))
    assert.equal(Number(id[0]), i + 1)
  })
})
test('搜索能识别初学者的问法，也保留课号、短词和未收录查询', () => {
  for (const [key, inputs] of Object.entries({
    通识入门: ['AI 入门', '零基础', '请问怎么用ＡＩ？', '如何学习AI', '零基础怎么学 AI'],
    网页路线: ['不写代码', '不会编程', '不需要安装'],
    开发路线: ['怎么用 Node.js 做 AI 助手', 'AI应用开发'],
    rag: ['如何入门RAG', 'RAG 是什么', '什么是 RAG？', '怎么让 AI 读文件'],
    记忆: ['为什么记不住我', 'AI 为什么会忘记上次对话'],
    幻觉: ['ai 为什么会瞎编'],
    '1.03': ['1.03'],
    mcp: ['MCP'],
    未收录: ['未收录'],
    '': ['   '],
  }))
    for (const input of inputs) assert.equal(searchIntent(input), key, input)
})
