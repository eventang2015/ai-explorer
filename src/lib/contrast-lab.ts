import { photos } from './store-terms.ts'
import { simulate, workflow } from './action-loop.ts'

type Pair = {
  key: string
  title: string
  lesson: string
  task: string
  options: [string, string]
  names: [string, string]
  show: (a: boolean, b: boolean) => [string, string, string]
  why: string
}
export const pairs: Pair[] = [
  {
    key: 'parameter-memory',
    title: '参数与记忆',
    lesson: '0.03',
    task: '看到「退」时，把消息送到哪个柜台？同时检查能不能带回小林上次的单号。',
    options: ['用训练样例把权重从 1 调到 3', '取回小林的历史单号'],
    names: ['参数 · 计算规则', '记忆 · 个人记录'],
    show: (tuned, read) => {
      const score = tuned ? 3 : 1
      return [
        '输入特征 1 × 权重 ' + score + ' = ' + score + ' 分。达到 2 分转售后。',
        read ? '本轮补入 AX1234。' : '本轮没有单号。',
        (score >= 2 ? '售后柜台' : '普通咨询') + ' · ' + (read ? '可以指明订单' : '还需询问订单'),
      ]
    },
    why: '参数变动会影响使用这条规则的所有消息。检索历史记录只改变这次拿到的材料。这里用一个权重演示，真实模型也可能从训练数据记住内容。',
  },
  {
    key: 'prompt-context',
    title: 'Prompt 与 Context',
    lesson: '0.18',
    task: '小林问「上次那张申请怎样了」。让助手回答得有条理，再让它拿到真实进度。',
    options: ['增加要求「先写结论」', '补入订单回执 R7'],
    names: ['Prompt · 这次要求', 'Context · 本轮可见材料'],
    show: (format, proof) => {
      const instruction = format ? '先写结论，再回答进度。' : '回答进度。'
      return [
        instruction,
        '问题 + 要求' + (proof ? ' + R7 处理中' : '，无回执'),
        (format ? '结论 · ' : '') + (proof ? '申请 R7 处理中。' : '还没有可核实的进度。'),
      ]
    },
    why: '这里把 Prompt 缩小到本次给模型的任务要求，它本身也会进入上下文。换措辞不能凭空得到回执。',
  },
  {
    key: 'memory-rag',
    title: 'Memory 与 RAG',
    lesson: '0.04',
    task: '小林问「上次那单要拍什么」。历史记录和有效制度各能补上哪句话？',
    options: ['取回小林的订单与型号', '按型号检索本店制度'],
    names: ['Memory · 用户历史', 'RAG · 引用制度'],
    show: (history, search) => {
      const hit = history && search
      return [
        history ? '小林上次的 AX1234 是 S10。' : '型号未知。',
        hit
          ? photos.id + ' ' + photos.fact
          : search
            ? '缺少检索条件，先询问型号。'
            : '尚未查制度。',
        hit ? 'AX1234 · ' + photos.fact : history ? '知道型号，照片要求仍待查。' : '请先提供型号。',
      ]
    },
    why: '记忆回答和谁、哪次有关，RAG 说明怎样把检索来的证据用于回答。它们能协作，个人记忆本身也可以通过检索取回。',
  },
  {
    key: 'embedding-db',
    title: 'Embedding 与向量数据库',
    lesson: '0.19',
    task: '在两份手册里找相近主题。选定问题的坐标，再改变查找位置，核对第一名是否变化。',
    options: ['把问题从「摔裂」换成「退钱」', '用向量库代替内存逐条比'],
    names: ['Embedding · 教学坐标', '向量库 · 保存和查找'],
    show: (money, db) => {
      const q = money ? [0, 1] : [1, 0]
      const rows = [
        { name: '破损', v: [0.9, 0.1] },
        { name: '退款', v: [0.2, 0.8] },
      ]
      const score = (v: number[]) => v[0] * q[0] + v[1] * q[1]
      const ranked = rows
        .map((r) => ({ label: r.name, score: score(r.v) }))
        .sort((a, b) => b.score - a.score)
      return [
        (money ? '退钱' : '摔裂') + ' → [' + q.join(', ') + ']。破损 [0.9, 0.1]，退款 [0.2, 0.8]。',
        (db ? '模拟库内精确检索' : '内存精确扫描') +
          ' · ' +
          ranked.map((x) => x.label + ' ' + x.score).join('，'),
        '点积最高 · ' + ranked[0].label,
      ]
    },
    why: '嵌入提供坐标，向量库负责存储和查找。这里手填二维向量，两条路径共用点积公式，未启动数据库。近似索引可能漏掉最近的答案。',
  },
  {
    key: 'api-tool',
    title: 'API 与 Tool',
    lesson: '0.20',
    task: '手机商城已有查单接口。客服助手却看不到查单按钮。把接口接给助手，再断开后端。',
    options: ['向助手开放查单工具', '让订单 API 离线'],
    names: ['API · 业务接口', 'Tool · 助手能用的动作'],
    show: (tool, offline) => [
      offline ? '商城查单超时。' : '商城收到 AX1234 已签收。',
      tool ? '助手可提出查订单，内部调用同一接口。' : '助手可用动作里没有查订单。',
      !tool
        ? '无法发起查询。'
        : offline
          ? '工具已执行，接口超时，签收情况未知。'
          : '助手查回已签收。',
    ],
    why: 'API 可以服务很多调用方。工具描述助手获准使用什么能力。工具背后也可以只是一段本地程序。',
  },
  {
    key: 'tool-mcp',
    title: 'Tool 与 MCP',
    lesson: '0.21',
    task: '同一个客服应用可以直接查订单，也能改走协议服务。接通服务，再试试移除业务能力。',
    options: ['改走已连通的 MCP 服务', '移除查单实现'],
    names: ['Tool · 实际工作', 'MCP · 连接方式'],
    show: (mcp, removed) => [
      removed ? '没有查单函数。' : '有可用的查单函数。',
      mcp ? '协议已连接，发现 ' + (removed ? 0 : 1) + ' 个工具。' : '本地直连，无需协议。',
      removed ? '没有可调用的工具。' : '查单 1 次 · AX1234 已签收。',
    ],
    why: 'MCP 约定应用与服务怎样发现、调用能力。连接成功不能代替业务实现，直连时也能有工具。',
  },
  {
    key: 'prompt-skill',
    title: 'Prompt 与 Skill',
    lesson: '0.22',
    task: '同样要求写出依据。只给第一张工单一句要求，再把要求放进可重复加载的手册。',
    options: ['第一单临时要求列编号', '两单都加载换货手册'],
    names: ['Prompt · 第一单', 'Skill · 下一单'],
    show: (once, skill) => [
      'AX1234 · ' +
        (once ? '收到临时要求。' : '没有临时要求。') +
        (once || skill ? '引用 ' + photos.id + '。' : '仅说明要求。'),
      skill ? 'AX1235 再次加载手册，保留编号。' : 'AX1235 没有继承上一单的要求。',
      '两张草稿中，有 ' + (Number(once || skill) + Number(skill)) + ' 张带编号。',
    ],
    why: '临时提示也能保存复用。手册把适用范围、操作说明和材料组织在一起，加载时仍可能变成模型读到的指令。',
  },
  {
    key: 'skill-workflow',
    title: 'Skill 与 Workflow',
    lesson: '0.23',
    task: '收到一份未经确认的换货提案。让助手记住要询问，再让程序真正检查。',
    options: ['加载要求确认的手册', '启用提交前确认关卡'],
    names: ['Skill · 行为提示', 'Workflow · 执行关卡'],
    show: (guide, gate) => [
      guide ? '草稿提醒「请先确认」。' : '草稿缺少确认提醒。',
      gate ? '程序检查到未确认，拦截写入。' : '程序未检查确认，放行错误提案。',
      gate ? '写入 0 次。' : '教学反例 · 错误写入 1 次。',
    ],
    why: '这里固定输入一份违规提案，隔离程序控制的影响。手册能指导回答，外部动作仍要靠可执行的检查把关。',
  },
  {
    key: 'workflow-agent',
    title: 'Workflow 与 Agent',
    lesson: '0.23',
    task: '把回执换成程序没见过的类型。再替助手选择一个处理动作，比较谁决定下一步。',
    options: ['把 R7 换成未知状态 K9', '让助手选择转人工'],
    names: ['Workflow · 固定分支', 'Agent · 你代选下一步'],
    show: (unknown, manual) => {
      const type = unknown ? '未知回执' : '已有申请'
      const fixed = workflow(type)
      const agent = simulate(type, ['查订单', manual ? '转人工核实' : '沿用原申请'])
      return [
        fixed.choices.join(' → ') + (fixed.next === null ? ' → 无匹配，暂停' : ''),
        agent.observations[1],
        unknown
          ? manual
            ? '保留未知状态，交人工。'
            : '没有可沿用的编号，需要改选。'
          : manual
            ? '用户已有记录，转人工多走一步。'
            : '两条路径都能沿用 R7。',
      ]
    },
    why: '工作流也能添加例外分支。智能体的特点是运行中根据观察选动作，这里由你代替模型选择。',
  },
  {
    key: 'agent-harness',
    title: 'Agent 与 Harness',
    lesson: '0.24',
    task: '模拟助手连续提议查单三次。把运行预算收紧，再让它主动提前停止。',
    options: ['读到回执就主动停止', '程序最多允许查两次'],
    names: ['Agent · 提议动作', 'Harness · 执行范围'],
    show: (stop, bound) => {
      const n = stop ? 1 : 3,
        actual = Math.min(n, bound ? 2 : 3)
      return [
        stop ? '只提议查询一次。' : '连续提议三次。',
        bound ? '第 3 次不会放行。' : '留出 3 次查询额度。',
        '实际查单 ' +
          actual +
          ' 次 · ' +
          (n > actual ? '程序叫停' : stop ? '助手停止' : '样例结束'),
      ]
    },
    why: '动态选择回答“接下来想做什么”。运行框架提供工具、检查授权和限制次数等控制。预算只限制次数，不保证动作正确。',
  },
  {
    key: 'rag-tuning',
    title: 'RAG 与微调',
    lesson: '0.04',
    task: '门店刚更新照片要求，同时希望答复统一分栏。分别改动资料和模型行为。',
    options: ['检索到最新版条款', '模拟微调后惯用分栏格式'],
    names: ['RAG · 本轮外部证据', '微调 · 模型行为'],
    show: (retrieved, trained) => [
      retrieved ? photos.id + ' ' + photos.fact : '没有带入新制度。',
      trained ? '模拟形成「依据／答复」习惯。' : '保留普通句式。',
      (trained ? '依据 · ' + (retrieved ? photos.id : '不足') + '　答复 · ' : '') +
        (retrieved ? photos.fact : '需核实最新要求。'),
    ],
    why: '检索可以补充经常变化的资料。微调会改变参数，也可能学到事实，但不保证掌握后续更新。这里仅演示两种效果，没有训练模型。',
  },
]
