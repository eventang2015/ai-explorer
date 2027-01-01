import entries from './catalog.json'
export const stages = [
  '模型原理',
  '模型调用',
  '上下文与记忆',
  '向量检索',
  '企业知识库',
  '工具与智能体',
  '工作流',
  '评测与网关',
  '应用架构',
]
export const short = [
  '模型原理',
  '模型调用',
  '上下文',
  '向量检索',
  '知识库',
  '智能体',
  '工作流',
  '评测网关',
  '应用架构',
]
export { repo } from '../lib/links'
const courses = import.meta.glob('../content/lessons/*.mdx')
export const catalog = entries.map((row) => ({
  ...row,
  stage: Number(row.id.split('.')[0]),
  ready: Boolean(courses['../content/lessons/' + row.id + '.mdx']),
}))
export const courseTitle = (id: string) =>
  id === '1.01' ? '为什么我们需要机器学习？' : catalog.find((r) => r.id === id)?.title
export const url = (id: string) => '/learn/' + id + '/'
export type Lesson = (typeof catalog)[number]
