import a from './guide/group0.json' with { type: 'json' }
import b from './guide/group1.json' with { type: 'json' }
import c from './guide/group2.json' with { type: 'json' }
import d from './guide/group3.json' with { type: 'json' }
import e from './guide/group4.json' with { type: 'json' }
import f from './guide/group5.json' with { type: 'json' }
import g from './guide/group6.json' with { type: 'json' }
import h from './guide/group7.json' with { type: 'json' }
export const words = [...a, ...b, ...c, ...d, ...e, ...f, ...g, ...h]
export const categories = [
  'AI 基础',
  '模型内部',
  '模型应用',
  '知识检索',
  '工具与协议',
  '智能体与记忆',
  '应用架构',
  '评测与可靠性',
]
export const featured = [
  'agent',
  'harness',
  'mcp',
  'skill',
  'rag',
  'context',
  'prompt',
  'short-memory',
  'long-memory',
]
const index = new Map(words.map((w) => [w.id, w]))
export const word = (id: string) => {
  const entry = index.get(id)
  if (!entry) throw Error('未收录的词条 ' + id)
  return entry
}
export const detail = (id: string) => '/concepts/' + id + '/'
export const aliases: Record<string, string[]> = {
  llm: ['大模型', 'LLMs'],
  agent: ['Agent', '智能体', '智能代理', 'Agents'],
  skill: ['Skills', '技能包', '操作手册'],
  prompt: ['提示工程', '提示词工程'],
  tool: ['工具函数'],
  'function-calling': ['工具调用', 'Tool Calling', '函数调用'],
  harness: ['运行框架', '智能体框架', '智能体运行框架'],
  'context-engineering': ['上下文管理'],
  'short-memory': ['会话记忆', '工作记忆', 'short term memory'],
  'long-memory': ['跨会话记忆', '长期偏好', 'long term memory'],
  'vector-db': ['向量库', 'Vector DB'],
  guardrails: ['护栏', '安全护栏'],
  state: ['状态机'],
  schema: ['结构约束'],
  embedding: ['向量化', '嵌入'],
  features: ['特征', '标签'],
  evaluation: ['评估', '评测', 'Eval'],
  token: ['分词', 'Tokens'],
  kv: ['键值缓存'],
  rag: ['检索增强'],
  window: ['上下文长度'],
  sse: ['流式传输'],
  rate: ['双限流'],
  generation: ['自回归'],
  summary: ['滑动窗口'],
  react: ['ReAct 模式'],
  gpt: ['GPT'],
  neuron: ['神经网络单元'],
  request: ['API 生命周期'],
  attention: ['注意力机制'],
  graphrag: ['图检索'],
  checkpoint: ['检查点'],
  'multi-agent': ['多 Agent', '多智能体'],
  human: ['人工审批'],
  isolation: ['多租户隔离'],
  resume: ['断线续传'],
}
export function names(id: string) {
  const w = word(id)
  const types =
    id === 'memory'
      ? [
          '语义记忆',
          '情景记忆',
          '程序性记忆',
          'Semantic memory',
          'Episodic memory',
          'Procedural memory',
        ]
      : []
  return [
    ...new Set([
      w.name,
      w.id.replaceAll('-', ' '),
      ...w.en.split(' · '),
      ...(aliases[id] ?? []),
      ...types,
    ]),
  ]
}
export const sources: Record<string, [string, string]> = {
  agent: [
    '智能体与工作流 · Anthropic',
    'https://www.anthropic.com/research/building-effective-agents',
  ],
  harness: [
    '长时任务的运行环境 · Anthropic',
    'https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents',
  ],
  skill: ['Agent Skills 格式规范', 'https://agentskills.io/specification'],
  mcp: ['MCP 架构与角色', 'https://modelcontextprotocol.io/docs/learn/architecture'],
  context: [
    '如何组织上下文 · Anthropic',
    'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents',
  ],
  memory: [
    '会话内与跨会话记忆 · LangChain',
    'https://docs.langchain.com/oss/javascript/concepts/memory',
  ],
  rag: ['检索增强生成 · Lewis 等', 'https://arxiv.org/abs/2005.11401'],
  transformer: ['Transformer 原始论文', 'https://arxiv.org/abs/1706.03762'],
  evaluation: [
    '如何评测智能体 · Anthropic',
    'https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents',
  ],
  langgraph: ['LangGraph.js 文档', 'https://docs.langchain.com/oss/javascript/langgraph/overview'],
  langchain: ['LangChain.js 文档', 'https://docs.langchain.com/oss/javascript/langchain/overview'],
  a2a: ['A2A 协作协议', 'https://a2a-protocol.org/latest/topics/key-concepts/'],
  graphrag: ['GraphRAG · Microsoft', 'https://microsoft.github.io/graphrag/'],
  react: ['ReAct 原始论文', 'https://arxiv.org/abs/2210.03629'],
  retrieval: [
    '两步与智能体式检索 · LangChain',
    'https://docs.langchain.com/oss/javascript/langchain/retrieval',
  ],
}
export function source(id: string) {
  if (sources[id]) return sources[id]
  const ref: Record<string, string> = {
    loop: 'agent',
    workflow: 'agent',
    prompt: 'context',
    'context-engineering': 'context',
    'short-memory': 'memory',
    'long-memory': 'memory',
    host: 'mcp',
    client: 'mcp',
    server: 'mcp',
    resource: 'mcp',
    template: 'mcp',
    'agentic-rag': 'retrieval',
    attention: 'transformer',
  }
  return sources[ref[id]]
}
// The course has a prerequisite graph. These edges describe one possible implementation.
export const relations: [string, string, string, string][] = [
  ['context', 'prompt', '组成', '任务指令可以占用本轮输入的一部分'],
  ['context', 'memory', '组成', '只纳入这次取回且许可使用的记忆片段'],
  ['agent', 'harness', '组成', '运行程序负责执行、保存与停止'],
  ['agent', 'llm', '组成', '由模型提出下一步，在新证据到达后重新选择'],
  ['harness', 'loop', '组成', '观察和行动可以循环多轮'],
  ['harness', 'guardrails', '组成', '校验通过才能写入'],
  ['harness', 'checkpoint', '组成', '把停在何处和回执编号一起保存'],
  ['rag', 'chunk', '组成', '入库时可把长制度分段并保留出处'],
  ['rag', 'hybrid', '组成', '召回阶段可以结合关键词与语义'],
  ['mcp', 'host', '组成', '宿主应用管理连接与用户选择'],
  ['mcp', 'client', '组成', '客户端按约定发消息'],
  ['mcp', 'server', '组成', '服务端提供经过授权的能力'],
  ['memory', 'short-memory', '组成', '同一任务里的单号与状态'],
  ['memory', 'long-memory', '组成', '经许可跨会话复用的偏好'],
  ['agent', 'rag', '调用', '需要制度依据时可以请求检索问答'],
  ['agent', 'tool', '调用', '模型提出查单，由程序校验后执行'],
  ['harness', 'skill', '调用', '匹配任务后读取相关操作步骤'],
  ['harness', 'client', '调用', '用客户端访问已接入的外部服务'],
  ['client', 'server', '调用', '按约定发现或请求能力'],
  ['server', 'rest', '调用', '查单工具可以复用原有业务接口'],
  ['server', 'rag', '调用', '可以把查制度的能力包装为 MCP 工具'],
  ['workflow', 'rag', '调用', '固定问答流程也能先查后答'],
  ['rag', 'llm', '调用', '用找到的材料生成有依据的答复'],
  ['harness', 'memory', '调用', '按身份和任务范围选取旧记录'],
  ['agent', 'workflow', '替代', '下一步完全可列举时，改走固定分支。也可以只把一个节点交给模型'],
  ['mcp', 'rest', '替代', '单个查单功能可以直连现有接口。两者范围不同，MCP 服务内部也可用 REST'],
  ['hybrid', 'bm25', '替代', '只按精确型号查资料时，可先试单路关键词检索'],
  [
    'knn',
    'hnsw',
    '替代',
    '在近邻检索中，可以用近似图搜索代替全量扫描，再验证召回率。两种做法都能寻找最近的 K 项',
  ],
  [
    'skill',
    'template',
    '替代',
    '若任务只有固定格式的改写，一份带参数的提示模板就可能够用，无需整套手册和脚本',
  ],
]
