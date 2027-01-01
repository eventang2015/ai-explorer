type LabResult = {
  rows: [string, string][]
  verdict: string
  reason: string
  bars?: [string, number][]
}
type PrimerLab = {
  title: string
  task: string
  fields: [string, string[]][]
  run: (choices: number[]) => LabResult
}

// These small, deterministic models have no network access or hidden training set.
const approaches = [
  [
    '规则',
    '人工列出的字词',
    '没有学习过程',
    '只看「换」字',
    '看到「换」就选换货。换一句带否定的留言，看看规则能否处理。',
  ],
  [
    '机器学习',
    '带有去向的历史留言',
    '从分组计数里学',
    '统计换货、退款票数',
    '从样本得到数字。不需要深度网络也能这样分流。',
  ],
  [
    '深度学习',
    '带有去向的历史留言',
    '训练多层网络',
    '给不同柜台打分',
    '用到机器学习和深度网络。只分类的模型未必能写一封道歉信。',
  ],
  [
    '大语言模型',
    '大量文字和本次任务说明',
    '此前训练过深度网络',
    '续写一个柜台名',
    '这个办法也用了深度学习。模型可能写出菜单之外的柜台，应用仍需核对。',
  ],
]
export type Ticket = { id: number; message: string; label: '换货' | '退款' }
export const originalTickets: Ticket[] = [
  { id: 1, message: '想换货', label: '换货' },
  { id: 2, message: '不想换，退钱', label: '换货' },
  { id: 3, message: '不要换，请退款', label: '退款' },
]

export function routeTickets([choice, negated]: number[], tickets: Ticket[]): LabResult {
  const [type, input, learning, method, explanation] = approaches[choice]
  const refund = tickets.filter((t) => t.label === '退款').length
  const change = tickets.length - refund
  const vote = choice === 1
  const result = vote
    ? refund === change
      ? '转人工'
      : refund > change
        ? '退款柜台'
        : '换货柜台'
    : negated && choice === 2
      ? '退款柜台'
      : '换货柜台'
  const right = negated ? '退款柜台' : '换货柜台'
  const reason = vote
    ? refund === change
      ? tickets.length
        ? '两边票数相同，先交给店员确认。'
        : '没有样本可以学习。先加一张有去向的便签。'
      : result === right
        ? '多数票这次选对了。保持这些标签，再换一句留言，看看另一种意思能否分对。'
        : '留言只要带「换」字就进同一组。核对一下便签上的去向，再看看哪边票数更多。'
    : !negated
      ? explanation
      : choice === 0
        ? '「换」字还在，规则照旧转给换货柜台。「不用」两个字没有参与判断。'
        : choice === 2
          ? '这次模拟网络认出了否定，只靠这一个结果还不能证明它总能分对。'
          : '模拟的续写选错了柜台。会写自然的句子，也可能误解顾客的意思。'
  return {
    rows: [
      ['依靠什么', input],
      ['怎样学', learning],
      ['怎样判断', method],
    ],
    bars: vote
      ? [
          ['换货', change],
          ['退款', refund],
        ]
      : undefined,
    verdict: type + ' → ' + result,
    reason,
  }
}
const samples = [
  ['想换货', '换货'],
  ['能换一台吗', '换货'],
  ['不想换了，退钱', '退款'],
  ['不想换，请退款', '退款'],
  ['不要换，请退钱', '退款'],
]
const messages = ['不想换，想退款', '能换一个吗', '别给我换了，我要退款']
const endings = [
  ['照片', '订单号'],
  ['提交', '撤销'],
]
const receiptRows = [
  [
    'R7 · 待审批',
    '与待审批冲突',
    '未说明送达日',
    '只确认受理',
    '当前回执不能证明申请已获批准。没有日期也不能推出周五一定送不到。',
  ],
  [
    'R7 · 已批准',
    '批准有据',
    '未说明送达日',
    '可以确认批准',
    '新回执只解决了审批问题。送达还要查配送记录。',
  ],
  [
    'R7 · 已批准，预计周五送到',
    '批准有据',
    '只写了预计',
    '保留「预计」',
    '把预计时间写成必然发生，会夸大确定性。可以转述承运方的预计时间。',
  ],
  [
    'R8 · 已批准，预计周五送到',
    '另一张申请',
    '另一张申请',
    '停下，先核对编号',
    '送来的整份材料属于 R8。即使内容很像，也无法证明 R7 的状态。',
  ],
]
export const primerLabs: Record<string, PrimerLab> = {
  '0.07': {
    title: '同一个结果，四种办法',
    task: '先试「不用换，退钱吧」，再切到历史计票。读一读三张便签，找出贴错的标签。只有历史计票会跟着便签变化，两种神经网络的输出为预设示意。',
    fields: [
      ['让谁来分流', ['手写条件', '历史计票', '多层分类网络', '语言模型续写']],
      ['小林的留言', ['能换一台吗？', '不用换，退钱吧']],
    ],
    run: (choices) => routeTickets(choices, originalTickets),
  },
  '0.08': {
    title: '教一次，再用同一张表问两次',
    task: '训练时从零数票，微调时在原表上补样本。先试推理，再补两张退款便签。重复推理会添票吗？本例用计票模拟，真实神经网络会更新权重。',
    fields: [
      ['训练用的便签', ['原来三张', '加一张退款', '加两张退款']],
      ['判断线索', ['只看「换」', '还区分「不想换」']],
      ['新留言', messages],
    ],
    run: ([added, detail, index]) => {
      const text = messages[index]
      const key = (s: string) => (detail && s.includes('不想换') ? '不想换' : '换')
      const all = samples.slice(0, 3 + added)
      const group = all.filter(([s]) => key(s) === key(text))
      const reimburse = group.filter(([, label]) => label === '退款').length
      const change = group.length - reimburse
      const decision = reimburse === change ? '平票，转人工' : reimburse > change ? '退款' : '换货'
      const target = index === 1 ? '换货' : '退款'
      const reason =
        decision === target
          ? '这句话分对了。保留设置，换一句不同说法，检查能否继续分对。'
          : reimburse === change
            ? '票数相同，按约定交给店员确认。试试多留一条判断线索。'
            : detail && index === 2
              ? '「别给我换了」也是否定，但程序只认「不想换」这个固定短语。'
              : '两种意思被装进同一组。多加一张样本会改票数，却没有改变程序能看见的线索。'
      return {
        rows: [
          [
            '加入的样本',
            all
              .slice(3)
              .map(([s]) => s)
              .join('、') || '无，保留原来三张',
          ],
          ['同组样本', group.length + ' / ' + all.length + ' 张'],
          ['顾客实际想要', target],
        ],
        bars: [
          ['换货', change],
          ['退款', reimburse],
        ],
        verdict: '分流结果 · ' + decision,
        reason,
      }
    },
  },
  '0.09': {
    title: '把第一步接回去',
    task: '把第一片接回前文，看看第二片可选什么。一步步往下生成，试试让它提前停下。票数是为演示设定的。',
    fields: [
      ['第一片', ['需要', '已经']],
      ['第二片', ['选票多的一片', '选票少的一片']],
    ],
    run: ([prefix, choice]) => {
      const head = '换货申请' + (prefix ? '已经' : '需要')
      const [a, b] = endings[prefix]
      const count = prefix ? 9 : 6
      return {
        rows: [
          ['当前前文', head],
          ['可用回执', '0 份，未查订单'],
        ],
        bars: [
          [a, count],
          [b, 10 - count],
        ],
        verdict: head + endings[prefix][choice] + '。',
        reason: prefix
          ? '份额来自假设的续写分布。即便「提交」占了九票，也没有一张申请回执。'
          : '这是一句可能的材料要求。还要查门店制度，才能知道小林的情况到底需要什么。',
      }
    },
  },
  '0.10': {
    title: '给一句承诺找依据',
    task: '草稿写着「申请 R7 已获批准，新音箱周五送到」。选一张回执，亲手修正审批与送达两处说法。',
    fields: [['核对的资料', ['待审批', '已批准', '附上预计时间', '换成另一单']]],
    run: ([receipt]) => {
      const [source, status, date, verdict, reason] = receiptRows[receipt]
      return {
        rows: [
          ['资料原文', source],
          ['申请编号', receipt === 3 ? '不匹配' : 'R7 匹配'],
          ['已获批准', status],
          ['周五送到', date],
        ],
        verdict,
        reason,
      }
    },
  },
  '0.11': {
    title: '把同一张图交给不同助手',
    task: '小林问「裂纹在哪儿？」先只交出文件名，再试原图和文字描述。对比哪种设置保留了位置，也保留了网罩的样子。',
    fields: [
      ['应用交出什么', ['只有文件名', '店员写的描述', '附带原图']],
      ['模型支持什么', ['只读文字', '文字和图像']],
    ],
    run: ([payload, vision]) => {
      const failed = payload === 2 && !vision
      const viewed = payload === 2 && !!vision
      const hasPosition = viewed || payload === 1
      return {
        rows: [
          ['交给模型', ['音箱裂纹.jpg', '店员描述「右下角有裂纹」', '问题文字与示意图'][payload]],
          ['位置依据', hasPosition ? '有，右下角' : '无可用位置'],
          ['可回看网罩', viewed ? '可以，图像已传入' : '不可以'],
        ],
        verdict: failed
          ? '输入类型不支持'
          : viewed
            ? '可以依据图像核对'
            : payload === 1
              ? '只能转述店员的描述'
              : '只知道文件名',
        reason: failed
          ? '本例直接拒绝不支持的输入。可改用支持看图的模型，或先由店员提供描述。'
          : viewed
            ? '拿到原图只说明有机会看清，仍可能误判。单张照片也无法确定受损时间。'
            : payload === 1
              ? '文字保留了位置，却没有包含网罩细节。描述是否准确也要核对。'
              : '文件名里没有位置。切换到会看图的模型，若仍没收到图片，也无从查看。',
      }
    },
  },
  '0.12': {
    title: '沿着订单号追一次',
    task: '假设小林已通过身份核验。先保持本机推理，打开查单，再换成云端推理。最后关闭查单，比较有哪些材料离开了设备。',
    fields: [
      ['生成回复的位置', ['本机推理', '云端推理']],
      ['门店工具', ['不查单', '查单成功', '查询超时']],
    ],
    run: ([cloud, tool]) => {
      const receipt = tool === 1
      const messages = '「音箱到哪了？」' + (receipt ? '和「运输中」' : '')
      return {
        rows: [
          ['发往门店', tool ? '订单号 AX1234' : '未发送'],
          ['门店回执', ['无', '运输中', '未收到'][tool]],
          ['发往云端模型', cloud ? messages : '未发送'],
          ['本机模型读取', cloud ? '未调用' : messages],
        ],
        verdict: receipt ? '有依据 · 运输中' : '状态未知',
        reason:
          (tool === 2
            ? '超时表示没等到结果，仍可能已发出订单号。'
            : receipt
              ? '状态来自获准的门店查询。'
              : '模型能接到问题，手头仍缺最新物流。') +
          (cloud
            ? '本例发出了改写后的问句，未发出订单号给云端模型。'
            : tool
              ? '生成在本机，也发生了门店通信。'
              : '本例没有调用远端服务。'),
      }
    },
  },
  '0.01': {
    title: '把回复和仓库记录并排',
    task: '让同一句「已提交」保持不变，分别核对三种仓库回执。什么情况下能确认受理？',
    fields: [['仓库查询', ['没查到回信', '同一订单的回执', '另一订单的回执']]],
    run: ([receipt]) => ({
      rows: [
        ['顾客的订单', 'AX1234'],
        ['助手的话', '换货已提交，请耐心等待'],
        ['仓库返回', ['查询超时', 'AX1234 · R7 · 待审批', 'AX9909 · R8 · 待审批'][receipt]],
      ],
      verdict: receipt === 1 ? '已受理，尚未批准' : '暂时无法核实',
      reason: [
        '没收到回信不能证明没有提交。保留原号，先核对再决定是否重试。',
        '回执能和当前订单对上。可以转述待审批，不能承诺已经发货。',
        '回执属于另一张订单。应停止引用并核对关联，不能把别人的记录当作这笔业务的证据。',
      ][receipt],
    }),
  },
  '0.02': {
    title: '抽到「签收」，订单就到了吗？',
    task: '把十张票排好，「签收」在前。先看第 8 张，再调低温度，让靠前的候选更占优势。保持票号不变，抽出的字会换吗？',
    fields: [
      ['温度示意 · 常温 / 低温', ['签收 7 票', '签收 9 票']],
      ['固定抽取的票号', ['第 8 张', '第 2 张', '第 10 张']],
    ],
    run: ([concentrated, choice]) => {
      const count = concentrated ? 9 : 7
      const ticket = [8, 2, 10][choice]
      return {
        rows: [
          ['前文', '您的音箱已经……'],
          ['抽中票号', String(ticket)],
          ['物流系统', '未查单，没有回执'],
        ],
        bars: [
          ['签收', count],
          ['发出', 10 - count],
        ],
        verdict: '您的音箱已经' + (ticket <= count ? '签收' : '发出') + '。',
        reason:
          '调整抽签份额只改变这句话。从候选里抽取叫采样。温度是调节份额的参数，调低通常会让靠前的候选更占优势。两套票数仅作示意，没有计算真实模型概率。',
      }
    },
  },
}
